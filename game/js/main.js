// main.js — boot, input, game loop and scene flow for SLINGSHOT 9.
// Scenes: garage (pick car + circuit) -> countdown -> race -> results.
// ?scene=cover|start|garage|finish opens a deterministic demo moment.

import { TRACKS, SEGMENT_LENGTH } from "./track-data.js";
import { createRace, stepRace, MAX_SPEED } from "./race-simulation.js";
import { renderRoadScene } from "./road-renderer.js";
import { drawRaceHud, drawCountdown, drawGarage, drawResults } from "./hud.js";
import { startAudio, setEngine, beep, gateChime, toggleMute } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
document.getElementById("fallback-note").style.display = "none";

const input = { left: false, right: false, up: false, down: false, drift: false, boost: false };
let selectedCar = 0, selectedTrack = 0;
let screen = "garage";
let state = createRace(TRACKS[selectedTrack], selectedCar);
let paused = false;
let lastMessage = "";
let lastCountdownBeep = 9;

function startRace() {
  state = createRace(TRACKS[selectedTrack], selectedCar);
  screen = "race";
  paused = false;
  lastCountdownBeep = 9;
}

function gateSegments() {
  return state.segments.filter(s => s.gate);
}

function demoCover() {
  startRace();
  const gate = gateSegments().at(-1);
  state.mode = "race";
  state.position = (gate.index - 27) * SEGMENT_LENGTH;
  state.playerX = -gate.gate.curveSign * 0.52;
  state.steerVisual = -gate.gate.curveSign * 0.7;
  state.drift = 0.8;
  state.speed = MAX_SPEED * 0.9;
  state.boostTimer = 1.4;
  state.boostMeter = 0.72;
  state.lap = 3; state.totalTime = 21.4; state.bestLap = 7.3; state.lastLap = 7.6; state.lapTime = 6.5;
  state.gatesHit = 9;
  const ahead = [[3700, -0.18], [7300, 0.12]];
  state.rivals.forEach((r, i) => {
    if (i < ahead.length) { r.z = state.position + ahead[i][0]; r.offset = ahead[i][1]; r.lap = 3; }
    else { r.z = state.position - (i - 1) * 900; r.offset = i % 2 ? 0.5 : -0.5; r.lap = 3; }
    r.speed = MAX_SPEED * r.pace;
  });
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      kind: "smoke", x: 452 + (i % 8) * 52, y: 642 - Math.floor(i / 8) * 20,
      vx: 0, vy: 0, life: 0.55 + (i % 5) * 0.09, size: 17 + (i % 4) * 6,
    });
  }
}

function demoStart() {
  startRace();
  state.position = state.trackLength - 34 * SEGMENT_LENGTH;
  state.countdown = 2.6;
  state.rivals.forEach((r, i) => { r.speed = 0; r.z = state.position + 2700 + (7 - i) * 920; r.offset = i % 2 ? 0.46 : -0.46; });
}

function demoFinish() {
  startRace();
  state.mode = "finish"; state.finished = true; state.finalPosition = 2;
  state.position = 8 * SEGMENT_LENGTH;
  state.lap = 4; state.totalTime = 22.8; state.bestLap = 7.1; state.lastLap = 7.4;
  state.gatesHit = 11; state.speed = MAX_SPEED * 0.42;
  state.rivals.forEach((r, i) => {
    if (i === 0) { r.lap = 4; r.z = state.position + 2600; }
    else { r.lap = 3; r.z = state.trackLength - i * 1700; }
  });
}

const scene = new URLSearchParams(location.search).get("scene");
if (scene === "cover") demoCover();
else if (scene === "start") demoStart();
else if (scene === "finish") demoFinish();
else if (scene === "garage") { screen = "garage"; state.position = 30 * SEGMENT_LENGTH; }

const KEYMAP = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  Space: "drift", ShiftLeft: "boost", ShiftRight: "boost",
};

addEventListener("keydown", (event) => {
  startAudio();
  if (KEYMAP[event.code]) { input[KEYMAP[event.code]] = true; event.preventDefault(); }
  if (screen === "garage") {
    if (event.code === "ArrowLeft" || event.code === "KeyA") selectedCar = (selectedCar + 2) % 3;
    if (event.code === "ArrowRight" || event.code === "KeyD") selectedCar = (selectedCar + 1) % 3;
    if (event.code === "ArrowUp" || event.code === "KeyW") selectedTrack = (selectedTrack + 2) % 3;
    if (event.code === "ArrowDown" || event.code === "KeyS") selectedTrack = (selectedTrack + 1) % 3;
    if (event.code === "Enter") startRace();
    state = createRace(TRACKS[selectedTrack], selectedCar);
    state.position = 30 * SEGMENT_LENGTH;
  } else {
    if (event.code === "Enter" && state.mode === "finish") startRace();
    if (event.code === "KeyG") { screen = "garage"; state = createRace(TRACKS[selectedTrack], selectedCar); state.position = 30 * SEGMENT_LENGTH; }
    if (event.code === "KeyR") startRace();
    if (event.code === "KeyP") paused = !paused;
  }
  if (event.code === "KeyM") toggleMute();
});
addEventListener("keyup", (event) => {
  if (KEYMAP[event.code]) input[KEYMAP[event.code]] = false;
});

canvas.addEventListener("pointerdown", (event) => {
  startAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * W;
  const y = (event.clientY - rect.top) / rect.height * H;
  if (screen === "garage") {
    for (let i = 0; i < 3; i++) {
      if (x > 70 + i * 390 && x < 430 + i * 390 && y > 138 && y < 390) selectedCar = i;
      if (x > 70 + i * 390 && x < 430 + i * 390 && y > 418 && y < 596) selectedTrack = i;
    }
    if (y > H - 100) startRace();
    else { state = createRace(TRACKS[selectedTrack], selectedCar); state.position = 30 * SEGMENT_LENGTH; }
  } else if (state.mode === "finish") startRace();
});

for (const [id, key] of [["touch-left", "left"], ["touch-right", "right"], ["touch-gas", "up"], ["touch-brake", "down"]]) {
  const button = document.getElementById(id);
  button.addEventListener("pointerdown", (e) => { e.preventDefault(); startAudio(); if (screen === "garage") startRace(); input[key] = true; });
  button.addEventListener("pointerup", () => { input[key] = false; });
  button.addEventListener("pointerleave", () => { input[key] = false; });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (screen === "race" && !paused && !scene) {
    const before = state.mode;
    stepRace(state, input, dt);
    if (state.mode === "countdown") {
      const n = Math.ceil(state.countdown);
      if (n !== lastCountdownBeep && n <= 3) { lastCountdownBeep = n; beep(440, 0.12); }
    }
    if (before === "countdown" && state.mode === "race") beep(880, 0.3, 0.11);
    if (state.message && state.message !== lastMessage) gateChime(state.messageKind);
    lastMessage = state.message;
  }
  renderRoadScene(ctx, W, H, state, now / 1000);
  if (screen === "garage") drawGarage(ctx, W, H, selectedCar, selectedTrack);
  else if (state.mode === "finish") drawResults(ctx, W, H, state);
  else {
    drawRaceHud(ctx, W, H, state);
    if (state.mode === "countdown") drawCountdown(ctx, W, H, state);
    if (paused) {
      ctx.fillStyle = "rgba(8,35,61,.6)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff"; ctx.font = "900 54px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("PAUSED — P TO RESUME", W / 2, H / 2);
    }
  }
  setEngine(state.speed / MAX_SPEED, screen === "race" && state.mode === "race");
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
