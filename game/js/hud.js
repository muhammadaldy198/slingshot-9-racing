// hud.js — race plates, minimap, decision pill, garage and results screens.
// The interface hugs the corners and stays off the road.

import { CARS, TRACKS, TOTAL_LAPS } from "./track-data.js";
import { drawSideCar, drawRearCar } from "./car-art.js";
import { formatTime, racePosition, standings, MAX_SPEED } from "./race-simulation.js";

export function plate(ctx, x, y, w, h, fill = "rgba(8,35,61,.88)") {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.stroke();
}

function text(ctx, str, x, y, size, color = "#ffffff", align = "left", weight = 900) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Arial, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function drawRaceHud(ctx, w, h, state) {
  // Title plate, top-left.
  plate(ctx, 18, 16, 318, 76);
  text(ctx, "SLINGSHOT 9", 36, 44, 34, "#ffc400");
  text(ctx, "BRAKE INSIDE · SLING OUTSIDE", 36, 74, 15, "#cfe8f7");
  // Lap and position, top-centre.
  plate(ctx, w / 2 - 196, 16, 392, 76);
  text(ctx, `LAP ${Math.min(state.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, w / 2 - 172, 55, 42);
  text(ctx, `POS ${racePosition(state)}/8`, w / 2 + 172, 55, 42, "#7dff9a", "right");
  // Clock, top-right.
  plate(ctx, w - 272, 16, 254, 76);
  text(ctx, formatTime(state.totalTime), w - 145, 42, 36, "#ffffff", "center");
  text(ctx, `BEST ${formatTime(state.bestLap)}  LAST ${formatTime(state.lastLap)}`, w - 145, 74, 15, "#cfe8f7", "center");
  drawMinimap(ctx, 18, h - 196, 252, 178, state);
  drawSpeedometer(ctx, w - 270, h - 196, 252, 178, state);
  drawDecisionPill(ctx, w, h, state);
  if (state.messageTimer > 0 && state.message) {
    const colors = { grip: "#1450b4", sling: "#e85d04", miss: "#8f1d1d", go: "#137a3a" };
    ctx.font = "900 30px Arial, sans-serif";
    const tw = ctx.measureText(state.message).width + 56;
    plate(ctx, w / 2 - tw / 2, 108, tw, 54, colors[state.messageKind] || "#10243e");
    text(ctx, state.message, w / 2, 136, 30, "#ffffff", "center");
  }
}

function drawSpeedometer(ctx, x, y, w, h, state) {
  plate(ctx, x, y, w, h);
  const kmh = Math.round(state.speed / MAX_SPEED * 248);
  const pct = Math.min(1, state.speed / (MAX_SPEED * 1.16));
  ctx.lineWidth = 17; ctx.strokeStyle = "rgba(255,255,255,.18)";
  ctx.beginPath(); ctx.arc(x + w / 2, y + 92, 66, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  ctx.strokeStyle = state.boostTimer > 0 ? "#ff7a1a" : "#35c4f2";
  ctx.beginPath(); ctx.arc(x + w / 2, y + 92, 66, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * pct)); ctx.stroke();
  text(ctx, String(kmh), x + w / 2 - 22, y + 92, 58, "#ffffff", "center");
  text(ctx, "km/h", x + w / 2 + 58, y + 104, 19, "#cfe8f7", "center");
  text(ctx, "BOOST", x + 22, y + h - 24, 15, "#ffc400");
  ctx.fillStyle = "rgba(255,255,255,.2)";
  ctx.beginPath(); ctx.roundRect(x + 84, y + h - 32, w - 106, 14, 7); ctx.fill();
  ctx.fillStyle = "#ffc400";
  ctx.beginPath(); ctx.roundRect(x + 84, y + h - 32, (w - 106) * state.boostMeter, 14, 7); ctx.fill();
}

export function mapPoint(track, fraction, x, y, w, h) {
  const pts = track.map;
  const scaled = ((fraction % 1) + 1) % 1 * (pts.length - 1);
  const i = Math.floor(scaled), t = scaled - i;
  const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
  return [x + (a[0] + (b[0] - a[0]) * t) * w, y + (a[1] + (b[1] - a[1]) * t) * h];
}

function drawMinimap(ctx, x, y, w, h, state) {
  plate(ctx, x, y, w, h);
  text(ctx, state.track.name, x + 16, y + 24, 16, "#ffc400");
  text(ctx, `GATES ${state.gatesHit}/${state.gatesTotal}`, x + w - 14, y + 24, 13, "#cfe8f7", "right");
  const mx = x + 16, my = y + 40, mw = w - 32, mh = h - 56;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  for (const [width, color] of [[13, "#ffffff"], [8, "#33475c"]]) {
    ctx.lineWidth = width; ctx.strokeStyle = color;
    ctx.beginPath();
    state.track.map.forEach(([px, py], i) => {
      const sx = mx + px * mw, sy = my + py * mh;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  }
  // Finish flag at the start point.
  const [fx, fy] = mapPoint(state.track, 0, mx, my, mw, mh);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? "#10243e" : "#ffffff";
    ctx.fillRect(fx - 3 + i * 7, fy - 20 + j * 7, 7, 7);
  }
  for (const r of state.rivals) {
    const [rx, ry] = mapPoint(state.track, r.z / state.trackLength, mx, my, mw, mh);
    ctx.fillStyle = r.body;
    ctx.beginPath(); ctx.arc(rx, ry, 6, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  }
  const [px, py] = mapPoint(state.track, state.position / state.trackLength, mx, my, mw, mh);
  ctx.fillStyle = state.car.body;
  ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#10243e"; ctx.stroke();
}

function drawDecisionPill(ctx, w, h, state) {
  if (state.mode !== "race") return;
  const pw = 560, x = w / 2 - pw / 2, y = h - 62;
  ctx.beginPath(); ctx.roundRect(x, y, pw / 2, 46, [23, 0, 0, 23]);
  ctx.fillStyle = state.gripTimer > 0 ? "#2f7fe0" : "rgba(20,80,180,.92)"; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + pw / 2, y, pw / 2, 46, [0, 23, 23, 0]);
  ctx.fillStyle = state.boostTimer > 0 ? "#ff8c2e" : "rgba(232,93,4,.92)"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(x, y, pw, 46, 23); ctx.stroke();
  text(ctx, "◀ BRAKE · GRIP", x + pw / 4, y + 24, 24, "#ffffff", "center");
  text(ctx, "SLING · BOOST ▶", x + pw * 0.75, y + 24, 24, "#ffffff", "center");
  // Marker showing where the car sits across the road right now.
  const mx = w / 2 + Math.max(-1, Math.min(1, state.playerX)) * pw * 0.42;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(mx - 11, y - 14); ctx.lineTo(mx + 11, y - 14); ctx.lineTo(mx, y - 2);
  ctx.closePath(); ctx.fill();
}

export function drawCountdown(ctx, w, h, state) {
  const n = Math.ceil(state.countdown);
  plate(ctx, w / 2 - 250, 106, 500, 152);
  text(ctx, state.track.name, w / 2, 140, 36, "#ffc400", "center");
  text(ctx, "3 LAPS · 8 CARS · PICK YOUR LINE", w / 2, 176, 20, "#cfe8f7", "center");
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < 4 - Math.min(3, n) ? "#ff2e2e" : "rgba(255,255,255,.25)";
    ctx.beginPath(); ctx.arc(w / 2 - 96 + i * 64, 222, 24, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#10243e"; ctx.stroke();
  }
  text(ctx, n > 0 ? String(n) : "GO!", w / 2 + 118, 224, 52, "#ffffff", "center");
}

export function drawGarage(ctx, w, h, selectedCar, selectedTrack) {
  ctx.fillStyle = "rgba(8,35,61,.45)"; ctx.fillRect(0, 0, w, h);
  text(ctx, "SLINGSHOT 9", w / 2, 58, 62, "#ffc400", "center");
  text(ctx, "9 GATES · 8 CARS · 3 LAPS — BRAKE INSIDE, SLING OUTSIDE", w / 2, 104, 22, "#ffffff", "center");
  CARS.forEach((car, i) => {
    const x = 70 + i * 390, y = 138, cw = 360, ch = 252;
    plate(ctx, x, y, cw, ch, i === selectedCar ? "rgba(255,243,196,.97)" : "rgba(8,35,61,.9)");
    drawSideCar(ctx, x + cw / 2, y + 118, 300, car);
    text(ctx, car.name, x + cw / 2, y + 146, 27, i === selectedCar ? "#10243e" : "#ffffff", "center");
    text(ctx, car.blurb, x + cw / 2, y + 176, 16, i === selectedCar ? "#33475c" : "#cfe8f7", "center", 700);
    const stats = [["SPEED", car.topSpeed], ["GRIP", car.grip], ["BOOST", car.boost]];
    stats.forEach(([label, value], j) => {
      const sy = y + 202 + j * 17;
      text(ctx, label, x + 28, sy, 13, i === selectedCar ? "#10243e" : "#cfe8f7");
      ctx.fillStyle = "rgba(127,127,127,.35)";
      ctx.beginPath(); ctx.roundRect(x + 104, sy - 6, 220, 11, 5); ctx.fill();
      ctx.fillStyle = i === selectedCar ? "#e85d04" : "#35c4f2";
      ctx.beginPath(); ctx.roundRect(x + 104, sy - 6, 220 * Math.min(1, value / 1.12), 11, 5); ctx.fill();
    });
  });
  TRACKS.forEach((track, i) => {
    const x = 70 + i * 390, y = 418, cw = 360, ch = 178;
    plate(ctx, x, y, cw, ch, i === selectedTrack ? "rgba(255,243,196,.97)" : "rgba(8,35,61,.9)");
    const ink = i === selectedTrack ? "#10243e" : "#ffffff";
    text(ctx, track.name, x + 26, y + 32, 27, ink);
    text(ctx, track.tagline, x + 26, y + 62, 16, i === selectedTrack ? "#33475c" : "#cfe8f7", "left", 700);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    for (const [width, color] of [[11, "#ffffff"], [6, "#33475c"]]) {
      ctx.lineWidth = width; ctx.strokeStyle = color;
      ctx.beginPath();
      track.map.forEach(([px, py], j) => {
        const sx = x + 66 + px * 228, sy = y + 74 + py * 96;
        if (j === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }
  });
  plate(ctx, w / 2 - 430, h - 86, 860, 58);
  text(ctx, "←→ CAR · ↑↓ TRACK · ENTER RACE · WASD DRIVE · SPACE DRIFT · SHIFT BOOST", w / 2, h - 57, 20, "#ffffff", "center");
}

export function drawResults(ctx, w, h, state) {
  ctx.fillStyle = "rgba(8,35,61,.55)"; ctx.fillRect(0, 0, w, h);
  const rows = standings(state);
  text(ctx, `FINISH — P${state.finalPosition} OF 8`, w / 2, 74, 56, "#ffc400", "center");
  text(ctx, `${state.track.name} · TIME ${formatTime(state.totalTime)} · BEST LAP ${formatTime(state.bestLap)} · GATES ${state.gatesHit}/${state.gatesTotal}`,
    w / 2, 122, 22, "#ffffff", "center");
  // Podium: top three cars on steps.
  const podiumCars = [rows[1], rows[0], rows[2]];
  const steps = [150, 205, 112];
  podiumCars.forEach((row, i) => {
    if (!row) return;
    const x = w / 2 - 300 + i * 300, base = 470, stepH = steps[i];
    ctx.fillStyle = ["#c0c8d0", "#ffc400", "#d98a4a"][i];
    ctx.beginPath(); ctx.roundRect(x - 118, base - stepH, 236, stepH, 10); ctx.fill();
    text(ctx, String([2, 1, 3][i]), x, base - stepH / 2, 54, "#10243e", "center");
    const car = row.you ? state.car : { body: row.body, dark: "#333", accent: "#fff", shape: "wedge", number: "" };
    drawRearCar(ctx, x, base - stepH - 6, 215, car, {});
    text(ctx, row.name, x, base - stepH - 118, 26, row.you ? "#ffc400" : "#ffffff", "center");
  });
  plate(ctx, w / 2 - 330, 492, 660, 168);
  rows.forEach((row, i) => {
    const y = 516 + i * 18.5;
    ctx.fillStyle = row.body; ctx.fillRect(w / 2 - 300, y - 7, 22, 14);
    text(ctx, `${i + 1}. ${row.name}`, w / 2 - 264, y, 18, row.you ? "#ffc400" : "#ffffff");
    text(ctx, row.you ? formatTime(state.totalTime) : `LAP ${Math.min(row.lap, TOTAL_LAPS)}`, w / 2 + 300, y, 18, "#cfe8f7", "right");
  });
  text(ctx, "ENTER — RACE AGAIN · G — GARAGE", w / 2, h - 26, 20, "#ffffff", "center");
}
