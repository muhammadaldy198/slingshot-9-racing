// road-renderer.js — pseudo-3D projection: road, kerbs, scenery, rivals,
// the player's big foreground car, drift smoke and boost speed streaks.

import { ROAD_WIDTH, SEGMENT_LENGTH, segmentAt } from "./track-data.js";
import { drawRearCar } from "./car-art.js";
import { drawSkyAndPeaks, drawPine, drawRock, drawDecisionSign, drawGateArch, drawFinishGantry } from "./scenery.js";

const CAMERA_HEIGHT = 1180;
const CAMERA_DEPTH = 0.84;
const DRAW_DISTANCE = 96;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(point, cameraX, cameraY, cameraZ, w, h) {
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = (point.world.y || 0) - cameraY;
  point.camera.z = (point.world.z || 0) - cameraZ;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, point.camera.z);
  point.screen.x = Math.round(w / 2 + point.screen.scale * point.camera.x * w / 2);
  point.screen.y = Math.round(h / 2 - point.screen.scale * point.camera.y * h / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_WIDTH * w / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function renderSegment(ctx, w, state, segment) {
  const p1 = segment.p1.screen, p2 = segment.p2.screen;
  const light = segment.color === "light";
  const ground = light ? state.track.groundA : state.track.groundB;
  ctx.fillStyle = ground;
  ctx.fillRect(0, p2.y, w, p1.y - p2.y);
  const r1 = p1.w / 7, r2 = p2.w / 7;
  const kerb = light ? "#e83a30" : "#ffffff";
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, kerb);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, kerb);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, light ? "#46586a" : "#3d4f61");
  if (segment.index === 2 || segment.index === 3) {
    // Checkered finish strip painted across the road.
    const cells = 10;
    for (let i = 0; i < cells; i++) {
      const ax1 = p1.x - p1.w + (2 * p1.w * i) / cells, ax2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / cells;
      const bx1 = p2.x - p2.w + (2 * p2.w * i) / cells, bx2 = p2.x - p2.w + (2 * p2.w * (i + 1)) / cells;
      polygon(ctx, ax1, p1.y, ax2, p1.y, bx2, p2.y, bx1, p2.y, (i + segment.index) % 2 ? "#10243e" : "#ffffff");
    }
  } else if (light) {
    const l1 = p1.w / 36, l2 = p2.w / 36;
    for (const lane of [-0.34, 0.34]) {
      polygon(ctx, p1.x + p1.w * lane - l1, p1.y, p1.x + p1.w * lane + l1, p1.y,
        p2.x + p2.w * lane + l2, p2.y, p2.x + p2.w * lane - l2, p2.y, "#ffe9a8");
    }
  }
}

function drawSprite(ctx, w, state, segment, sprite) {
  const p = segment.p1.screen;
  const roadHalf = p.w;
  const x = p.x + p.scale * sprite.offset * ROAD_WIDTH * w / 2;
  const y = p.y;
  if (y > segment.clip + 4 && sprite.kind !== "gate-arch" && sprite.kind !== "finish-gantry") return;
  if (sprite.kind === "pine") drawPine(ctx, x, y, Math.min(235, Math.max(6, roadHalf * 0.8 * sprite.scale)), state.track);
  else if (sprite.kind === "rock") drawRock(ctx, x, y, Math.max(6, roadHalf * 0.8));
  else if (sprite.kind === "sign-brake" || sprite.kind === "sign-sling") drawDecisionSign(ctx, x, y, roadHalf, sprite.kind);
  else if (sprite.kind === "gate-arch") drawGateArch(ctx, p.x, y, roadHalf, sprite.curveSign);
  else if (sprite.kind === "finish-gantry") drawFinishGantry(ctx, p.x, y, roadHalf);
}

function drawRivalsInSegment(ctx, w, state, segment) {
  for (const rival of state.rivals) {
    const rivalSegment = segmentAt(state.segments, rival.z);
    if (rivalSegment !== segment) continue;
    const pct = (rival.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
    const p1 = segment.p1.screen, p2 = segment.p2.screen;
    const scale = p1.scale + (p2.scale - p1.scale) * pct;
    const x = p1.x + (p2.x - p1.x) * pct + scale * rival.offset * ROAD_WIDTH * w / 2;
    const y = p1.y + (p2.y - p1.y) * pct;
    const carW = Math.max(8, scale * ROAD_WIDTH * w / 2 * 0.62);
    if (y > segment.clip + carW * 0.2) continue;
    drawRearCar(ctx, x, y, carW, rival, { flame: rival.speed > 5700 });
    if (carW > 118) {
      ctx.font = "900 15px Arial, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const label = rival.name, tw = ctx.measureText(label).width + 16;
      ctx.beginPath(); ctx.roundRect(x - tw / 2, y - carW * 0.62 - 24, tw, 22, 8);
      ctx.fillStyle = "rgba(8,35,61,.85)"; ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillText(label, x, y - carW * 0.62 - 12);
    }
  }
}

export function renderRoadScene(ctx, w, h, state, time) {
  drawSkyAndPeaks(ctx, w, h, state.track, state.skyDrift);
  const baseSegment = segmentAt(state.segments, state.position);
  const basePct = (state.position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = segmentAt(state.segments, state.position + PLAYER_Z);
  const playerPct = ((state.position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;

  let maxy = h, x = 0, dx = -(baseSegment.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = state.segments[(baseSegment.index + n) % state.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.clip = maxy;
    const cameraZ = state.position - (segment.looped ? state.trackLength : 0);
    project(segment.p1, state.playerX * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ, w, h);
    project(segment.p2, state.playerX * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ, w, h);
    x += dx; dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxy) continue;
    renderSegment(ctx, w, state, segment);
    drawn.push(segment);
    maxy = segment.p1.screen.y;
  }
  // Sprites and rivals back to front so nearer ones overlap correctly.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const segment = drawn[n];
    for (const sprite of segment.sprites) drawSprite(ctx, w, state, segment, sprite);
    drawRivalsInSegment(ctx, w, state, segment);
  }
  drawParticles(ctx, state);
  drawPlayerCar(ctx, w, h, state, time);
  if (state.boostTimer > 0) drawSpeedStreaks(ctx, w, h);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind === "smoke") {
      ctx.fillStyle = `rgba(240,246,250,${Math.min(0.75, p.life)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPlayerCar(ctx, w, h, state, time) {
  const speedPct = state.speed / 6800;
  const bounce = Math.sin(time * 31) * speedPct * 2.2;
  const carW = 468;
  const carX = w / 2 + state.steerVisual * 26;
  const carY = h - 74 + bounce;
  ctx.save();
  ctx.translate(carX, carY);
  ctx.rotate(state.steerVisual * 0.028 + state.drift * state.steerVisual * 0.05);
  ctx.translate(-carX, -carY);
  drawRearCar(ctx, carX, carY, carW, state.car, {
    steer: state.steerVisual,
    flame: state.boostTimer > 0,
  });
  ctx.restore();
  if (state.drift > 0.2) {
    ctx.strokeStyle = "rgba(20,24,29,.55)";
    ctx.lineWidth = 13; ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(carX + side * 188, carY - 4);
      ctx.quadraticCurveTo(carX + side * 250, carY + 26, carX + side * (300 + state.drift * 60), carY + 44);
      ctx.stroke();
    }
  }
}

function drawSpeedStreaks(ctx, w, h) {
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const y = 120 + ((i * 67) % 430);
    const len = 70 + (i % 4) * 34;
    const x = side < 0 ? 26 + (i % 3) * 36 : w - 26 - (i % 3) * 36;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * len, y + 12); ctx.stroke();
  }
}
