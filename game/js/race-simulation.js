// race-simulation.js — physics, rival AI, lap timing and the gate decision.
// The decision: at each sharp corner, commit inside for grip or outside for
// a slingshot boost. Sitting in the middle earns nothing.

import { CARS, RIVAL_FIELD, SEGMENT_LENGTH, TOTAL_LAPS, buildTrackSegments, segmentAt, trackLengthOf } from "./track-data.js";

export const MAX_SPEED = 6800;
const ACCEL = 3000, BRAKE = 5200, DECEL = 1400, OFFROAD_LIMIT = 2050;
const CENTRIFUGAL = 0.31;

export function createRace(track, carIndex) {
  const segments = buildTrackSegments(track);
  const rivals = RIVAL_FIELD.map((r, i) => ({
    ...r, z: 2700 + (7 - i) * 920, offset: i % 2 ? 0.48 : -0.48,
    speed: 0, lap: 1, finished: false, finishTime: 0, wobble: i * 1.7,
  }));
  return {
    track, segments, trackLength: trackLengthOf(segments),
    car: CARS[carIndex], carIndex,
    mode: "countdown", countdown: 3.6,
    position: 0, playerX: 0, speed: 0, steerVisual: 0,
    lap: 1, lapTime: 0, lastLap: 0, bestLap: 0, totalTime: 0,
    boostTimer: 0, gripTimer: 0, boostMeter: 0.45, drift: 0, scrape: 0,
    message: "", messageKind: "", messageTimer: 0,
    rivals, particles: [], skyDrift: 0, finished: false, finalPosition: 0,
    gatesHit: 0, gatesTotal: segments.filter(s => s.gate).length * TOTAL_LAPS,
  };
}

export function playerProgress(state) {
  return (state.lap - 1) * state.trackLength + state.position;
}

export function racePosition(state) {
  const mine = playerProgress(state);
  let pos = 1;
  for (const r of state.rivals) {
    if ((r.lap - 1) * state.trackLength + r.z > mine) pos++;
  }
  return pos;
}

export function standings(state) {
  const rows = state.rivals.map(r => ({
    name: r.name, body: r.body, you: false,
    progress: (r.lap - 1) * state.trackLength + r.z, lap: r.lap,
  }));
  rows.push({ name: "YOU", body: state.car.body, you: true, progress: playerProgress(state), lap: state.lap });
  return rows.sort((a, b) => b.progress - a.progress);
}

function say(state, text, kind) {
  state.message = text; state.messageKind = kind; state.messageTimer = 2.4;
}

function judgeGate(state, gate) {
  if (gate.takenLap === state.lap) return;
  gate.takenLap = state.lap;
  const inside = state.playerX * gate.curveSign;
  if (inside > 0.34) {
    state.gripTimer = 2.6; state.gatesHit++;
    state.boostMeter = Math.min(1, state.boostMeter + 0.18);
    say(state, "GRIP LINE — NO SLIDE", "grip");
  } else if (inside < -0.34) {
    state.boostTimer = 2.3; state.gatesHit++;
    say(state, "SLINGSHOT! +BOOST", "sling");
  } else {
    say(state, "NO LINE — PICK A SIDE", "miss");
  }
}

function stepRivals(state, dt) {
  const mine = playerProgress(state);
  for (const r of state.rivals) {
    const seg = segmentAt(state.segments, r.z);
    const cornerCap = MAX_SPEED * (1 - Math.min(0.42, Math.abs(seg.curve) * 0.075));
    // Rubber-banding keeps the field close for a whole race.
    const gap = ((r.lap - 1) * state.trackLength + r.z) - mine;
    const band = gap > 9000 ? 0.94 : gap < -9000 ? 1.05 : 1;
    const target = Math.min(MAX_SPEED * r.pace * band, cornerCap * (0.92 + r.pace * 0.1));
    r.speed += Math.sign(target - r.speed) * Math.min(Math.abs(target - r.speed), 2400 * dt);
    r.z += r.speed * dt;
    r.wobble += dt;
    const wanted = Math.sin(r.wobble * 0.55) * 0.55 - seg.curve * 0.06;
    r.offset += (wanted - r.offset) * Math.min(1, dt * 1.6);
    if (r.z >= state.trackLength) {
      r.z -= state.trackLength; r.lap++;
      if (r.lap > TOTAL_LAPS && !r.finished) { r.finished = true; r.finishTime = state.totalTime; }
    }
  }
}

export function stepRace(state, input, dt) {
  if (state.messageTimer > 0) state.messageTimer -= dt;
  state.particles = state.particles.filter(p => (p.life -= dt) > 0);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 60 * dt; }

  if (state.mode === "countdown") {
    state.countdown -= dt;
    if (state.countdown <= 0) { state.mode = "race"; say(state, "GO! BRAKE INSIDE · SLING OUTSIDE", "go"); }
    return;
  }
  if (state.mode !== "race") return;

  state.totalTime += dt; state.lapTime += dt;
  const seg = segmentAt(state.segments, state.position);
  const speedPct = state.speed / MAX_SPEED;
  const carTop = MAX_SPEED * state.car.topSpeed * (state.boostTimer > 0 ? 1.16 : 1);

  // Steering: stronger at speed, drift key sharpens the turn and scrubs speed.
  const steerRate = dt * (1.7 + speedPct * 1.5) * state.car.grip;
  if (input.left) state.playerX -= steerRate;
  if (input.right) state.playerX += steerRate;
  state.steerVisual += (((input.right ? 1 : 0) - (input.left ? 1 : 0)) - state.steerVisual) * Math.min(1, dt * 9);
  state.drift = input.drift && speedPct > 0.35 && (input.left || input.right) ? 1 : Math.max(0, state.drift - dt * 3);
  if (state.drift > 0) {
    state.playerX += state.steerVisual * dt * 1.1;
    state.boostMeter = Math.min(1, state.boostMeter + dt * 0.16);
    spawnSmoke(state);
  }

  // Corners throw the car wide unless the grip line was taken.
  if (state.gripTimer <= 0) {
    state.playerX -= seg.curve * speedPct * dt * CENTRIFUGAL / state.car.grip;
  } else state.gripTimer -= dt;
  if (state.boostTimer > 0) state.boostTimer -= dt;

  // Throttle, brake, manual boost, off-road drag, wall scrape.
  if (input.up) state.speed += ACCEL * dt * (state.boostTimer > 0 ? 1.5 : 1);
  else state.speed -= DECEL * dt;
  if (input.down) state.speed -= BRAKE * dt;
  if (input.boost && state.boostMeter > 0.02 && speedPct > 0.2) {
    state.boostTimer = Math.max(state.boostTimer, 0.25);
    state.boostMeter = Math.max(0, state.boostMeter - dt * 0.4);
  }
  const offroad = Math.abs(state.playerX) > 1.02;
  if (offroad && state.speed > OFFROAD_LIMIT) state.speed -= 3600 * dt;
  state.scrape = 0;
  if (Math.abs(state.playerX) > 1.85) {
    state.playerX = Math.sign(state.playerX) * 1.85;
    if (speedPct > 0.4) { state.scrape = 1; state.speed -= 1400 * dt; spawnSparks(state); }
  }
  state.speed = Math.max(0, Math.min(carTop, state.speed));

  const oldPosition = state.position;
  state.position += state.speed * dt;
  state.skyDrift += seg.curve * speedPct * dt * 26;

  // Gate judgement the moment the arch is crossed.
  const crossed = segmentAt(state.segments, state.position);
  if (crossed.gate && crossed !== segmentAt(state.segments, oldPosition)) judgeGate(state, crossed.gate);

  // Rival contact: a nudge costs speed, never a full stop.
  for (const r of state.rivals) {
    let dz = r.z - state.position;
    if (dz > state.trackLength / 2) dz -= state.trackLength;
    if (dz < -state.trackLength / 2) dz += state.trackLength;
    if (Math.abs(dz) < SEGMENT_LENGTH * 0.9 && Math.abs(r.offset - state.playerX) < 0.42 && state.speed > r.speed) {
      state.speed = r.speed * 0.94;
      state.playerX += state.playerX < r.offset ? -0.24 : 0.24;
      say(state, `CONTACT WITH ${r.name}!`, "miss");
    }
  }

  stepRivals(state, dt);

  if (state.position >= state.trackLength) {
    state.position -= state.trackLength;
    state.lastLap = state.lapTime; state.lapTime = 0;
    if (!state.bestLap || state.lastLap < state.bestLap) state.bestLap = state.lastLap;
    state.lap++;
    if (state.lap > TOTAL_LAPS) {
      state.mode = "finish"; state.finished = true;
      state.finalPosition = racePosition(state);
      say(state, "FINISH!", "go");
    } else {
      say(state, state.lap === TOTAL_LAPS ? "FINAL LAP — EVERY GATE COUNTS" : `LAP ${state.lap} OF ${TOTAL_LAPS}`, "go");
    }
  }
}

function spawnSmoke(state) {
  for (let i = 0; i < 2; i++) {
    state.particles.push({
      kind: "smoke", x: 640 + (Math.random() - 0.5) * 240, y: 668,
      vx: -state.steerVisual * 130 + (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 50,
      life: 0.7 + Math.random() * 0.4, size: 16 + Math.random() * 22,
    });
  }
}

function spawnSparks(state) {
  for (let i = 0; i < 3; i++) {
    state.particles.push({
      kind: "spark", x: 640 + Math.sign(state.playerX) * 190, y: 650,
      vx: -Math.sign(state.playerX) * (120 + Math.random() * 220), vy: -60 - Math.random() * 160,
      life: 0.35 + Math.random() * 0.25, size: 3 + Math.random() * 4,
    });
  }
}

export function formatTime(seconds) {
  if (!seconds) return "0:00.0";
  const m = Math.floor(seconds / 60), s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}
