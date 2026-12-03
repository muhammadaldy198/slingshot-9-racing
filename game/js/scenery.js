// scenery.js — sky, peaks, pines, decision signs, gate arches, finish gantry.

export function drawSkyAndPeaks(ctx, w, h, track, drift) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, track.sky[0]); sky.addColorStop(0.55, track.sky[1]); sky.addColorStop(1, track.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // Sun with a hard ring so it survives thumbnail shrink.
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(w * 0.845, h * 0.13, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,243,176,.55)"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(w * 0.845, h * 0.13, 48, 0, Math.PI * 2); ctx.stroke();
  // Clouds: flat-bottomed puffs.
  ctx.fillStyle = "rgba(255,255,255,.92)";
  for (const [cx, cy, s] of [[0.16, 0.12, 1], [0.42, 0.08, 0.7], [0.64, 0.17, 0.85]]) {
    const x = ((cx * w - drift * 0.4) % (w + 240) + w + 240) % (w + 240) - 120;
    ctx.beginPath();
    ctx.ellipse(x, cy * h, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * s, cy * h + 4, 44 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 46 * s, cy * h + 5, 40 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPeakRange(ctx, w, h, track.far, 0.46, drift * 0.25, 130, true);
  drawPeakRange(ctx, w, h, track.near, 0.55, drift * 0.6, 86, false);
}

function drawPeakRange(ctx, w, h, color, base, drift, amp, snowCaps) {
  const peaks = [0.0, 0.72, 0.18, 1.0, 0.3, 0.85, 0.12, 0.95, 0.38, 0.78, 0.05, 0.66, 0.0];
  const step = w / 6;
  const off = -((drift % step) + step) % step;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-step, h * base + 4);
  for (let i = 0; i < peaks.length; i++) {
    ctx.lineTo(off + i * step * 0.5, h * base - peaks[i] * amp);
  }
  ctx.lineTo(w + step, h * base + 4); ctx.closePath(); ctx.fill();
  if (snowCaps) {
    ctx.fillStyle = "#ffffff";
    for (let i = 1; i < peaks.length; i += 2) {
      const x = off + i * step * 0.5, y = h * base - peaks[i] * amp;
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 34);
      ctx.lineTo(x + 10, y + 24); ctx.lineTo(x, y + 34); ctx.lineTo(x - 12, y + 22);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawPine(ctx, x, y, size, track) {
  const hgt = size * 1.9;
  ctx.fillStyle = "rgba(10,25,40,.22)";
  ctx.beginPath(); ctx.ellipse(x, y, size * 0.42, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = track.trunk;
  ctx.fillRect(x - size * 0.045, y - hgt * 0.22, size * 0.09, hgt * 0.22);
  ctx.fillStyle = track.tree;
  for (let tier = 0; tier < 3; tier++) {
    const tw = size * (0.95 - tier * 0.24), ty = y - hgt * (0.18 + tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty); ctx.lineTo(x, ty - hgt * 0.42); ctx.lineTo(x + tw / 2, ty);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.beginPath();
  ctx.moveTo(x - size * 0.13, y - hgt * 0.86); ctx.lineTo(x, y - hgt * 1.02); ctx.lineTo(x + size * 0.13, y - hgt * 0.86);
  ctx.closePath(); ctx.fill();
}

export function drawRock(ctx, x, y, size) {
  ctx.fillStyle = "#7d8b96";
  ctx.beginPath();
  ctx.moveTo(x - size * .5, y); ctx.lineTo(x - size * .3, y - size * .55);
  ctx.lineTo(x + size * .12, y - size * .8); ctx.lineTo(x + size * .5, y - size * .3);
  ctx.lineTo(x + size * .52, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a7b4be";
  ctx.beginPath();
  ctx.moveTo(x - size * .3, y - size * .55); ctx.lineTo(x + size * .12, y - size * .8);
  ctx.lineTo(x + size * .2, y - size * .34); ctx.lineTo(x - size * .08, y - size * .3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x - size * .08, y - size * .66); ctx.lineTo(x + size * .12, y - size * .8);
  ctx.lineTo(x + size * .3, y - size * .6); ctx.lineTo(x + size * .05, y - size * .52);
  ctx.closePath(); ctx.fill();
}

function signBoard(ctx, x, y, w, bg, lines) {
  const hgt = w * 0.62;
  ctx.fillStyle = "#263238";
  ctx.fillRect(x - w * 0.035, y - hgt * 0.55, w * 0.07, hgt * 0.55);
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - hgt * 1.55, w, hgt, w * 0.07);
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = Math.max(2, w * 0.035); ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 ${w * 0.21}px Arial, sans-serif`;
  ctx.fillText(lines[0], x, y - hgt * 1.32);
  ctx.font = `900 ${w * 0.155}px Arial, sans-serif`;
  ctx.fillText(lines[1], x, y - hgt * 0.98);
}

export function drawDecisionSign(ctx, x, y, roadHalf, kind) {
  const w = Math.min(178, Math.max(34, roadHalf * 0.62));
  if (kind === "sign-brake") signBoard(ctx, x, y, w, "#1450b4", ["BRAKE", "GRIP ◀"]);
  else signBoard(ctx, x, y, w, "#e85d04", ["SLING", "BOOST ▶"]);
}

// The gate itself: two posts and a split banner — blue half over the inside
// line, orange half over the outside line. Thread either half to commit.
export function drawGateArch(ctx, x, y, roadHalf, curveSign) {
  const postH = roadHalf * 0.8, bannerH = Math.max(16, roadHalf * 0.24);
  for (const side of [-1, 1]) {
    ctx.fillStyle = side === curveSign ? "#1450b4" : "#e85d04";
    ctx.fillRect(x + side * roadHalf * 1.02 - roadHalf * 0.045, y - postH, roadHalf * 0.09, postH);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + side * roadHalf * 1.02 - roadHalf * 0.045, y - postH + i * postH / 4, roadHalf * 0.09, postH / 9);
  }
  const leftColor = curveSign < 0 ? "#1450b4" : "#e85d04";
  const rightColor = curveSign < 0 ? "#e85d04" : "#1450b4";
  ctx.fillStyle = leftColor;
  ctx.fillRect(x - roadHalf * 1.06, y - postH - bannerH, roadHalf * 1.06, bannerH);
  ctx.fillStyle = rightColor;
  ctx.fillRect(x, y - postH - bannerH, roadHalf * 1.06, bannerH);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - roadHalf * 0.012, y - postH - bannerH, roadHalf * 0.024, bannerH);
  if (roadHalf > 70) {
    ctx.font = `900 ${bannerH * 0.62}px Arial, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(curveSign < 0 ? "BRAKE · GRIP" : "SLING · BOOST", x - roadHalf * 0.53, y - postH - bannerH / 2 + 1);
    ctx.fillText(curveSign < 0 ? "SLING · BOOST" : "BRAKE · GRIP", x + roadHalf * 0.53, y - postH - bannerH / 2 + 1);
  }
}

export function drawFinishGantry(ctx, x, y, roadHalf) {
  const postH = roadHalf * 0.86, bannerH = Math.max(18, roadHalf * 0.26);
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#10243e";
    ctx.fillRect(x + side * roadHalf * 1.08 - roadHalf * 0.05, y - postH, roadHalf * 0.1, postH);
  }
  // Checkerboard banner.
  const bw = roadHalf * 2.26, cell = bw / 14;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? "#10243e" : "#ffffff";
    ctx.fillRect(x - bw / 2 + i * cell, y - postH - bannerH + j * bannerH / 2, cell + 1, bannerH / 2 + 1);
  }
  ctx.fillStyle = "#ffc400";
  const plateW = Math.min(bw * 0.52, Math.max(90, roadHalf * 1.1));
  ctx.beginPath(); ctx.roundRect(x - plateW / 2, y - postH - bannerH * 0.28, plateW, bannerH * 0.95, 8); ctx.fill();
  ctx.fillStyle = "#10243e";
  ctx.font = `900 ${bannerH * 0.62}px Arial, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (roadHalf > 55) ctx.fillText("FINISH", x, y - postH + bannerH * 0.2);
}
