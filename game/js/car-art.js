// car-art.js — every car drawn as vector shapes: rear view for the race,
// side profile for the garage and podium. Silhouettes differ by shape class.

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function rounded(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Rear three-quarter view. (x, y) is the ground centre, w the full width.
export function drawRearCar(ctx, x, y, w, car, opts = {}) {
  const h = w * (car.shape === "hauler" ? 0.52 : 0.44);
  const lean = (opts.steer || 0) * w * 0.03;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow.
  ctx.fillStyle = "rgba(10,25,40,.35)";
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.54, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // Boost flames first, behind the body.
  if (opts.flame) {
    for (const side of [-1, 1]) {
      const fx = side * w * 0.17, flick = 0.75 + Math.random() * 0.5;
      poly(ctx, [[fx - w * .045, -h * .16], [fx + w * .045, -h * .16], [fx, -h * .16 + h * .62 * flick]], "#ff7a1a");
      poly(ctx, [[fx - w * .026, -h * .16], [fx + w * .026, -h * .16], [fx, -h * .16 + h * .4 * flick]], "#ffd23e");
      poly(ctx, [[fx - w * .013, -h * .16], [fx + w * .013, -h * .16], [fx, -h * .16 + h * .22 * flick]], "#fff6d8");
    }
  }
  // Wide rear tyres with tread and hubs.
  for (const side of [-1, 1]) {
    const tx = side * w * 0.4 - w * 0.085;
    rounded(ctx, tx, -h * 0.46, w * 0.17, h * 0.46, w * 0.045, "#14181d");
    rounded(ctx, tx + w * 0.018, -h * 0.43, w * 0.045, h * 0.4, w * 0.02, "#2c333b");
    ctx.fillStyle = "#cfd8e0";
    ctx.beginPath(); ctx.arc(side * w * 0.4, -h * 0.16, w * 0.038, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.beginPath(); ctx.arc(side * w * 0.4, -h * 0.16, w * 0.018, 0, Math.PI * 2); ctx.fill();
  }
  // Body shell per silhouette class.
  if (car.shape === "hauler") {
    poly(ctx, [[-w*.42,-h*.12],[w*.42,-h*.12],[w*.4,-h*.62],[w*.3,-h*.92],[-w*.3,-h*.92],[-w*.4,-h*.62]], car.body);
    poly(ctx, [[-w*.42,-h*.12],[w*.42,-h*.12],[w*.41,-h*.3],[-w*.41,-h*.3]], car.dark);
    rounded(ctx, -w * .26, -h * .88, w * .52, h * .3, w * .03, "#16324a");
    rounded(ctx, -w * .26, -h * .88, w * .52, h * .09, w * .03, "#7fc4e8");
  } else if (car.shape === "dart") {
    poly(ctx, [[-w*.44,-h*.1],[w*.44,-h*.1],[w*.34,-h*.5],[w*.13,-h*.78],[-w*.13,-h*.78],[-w*.34,-h*.5]], car.body);
    poly(ctx, [[-w*.1,-h*.78],[w*.1,-h*.78],[w*.07,-h*.42],[-w*.07,-h*.42]], car.dark);
    ctx.fillStyle = "#16324a";
    ctx.beginPath(); ctx.ellipse(lean, -h * .66, w * .11, h * .15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9fd8f2";
    ctx.beginPath(); ctx.ellipse(lean - w * .03, -h * .7, w * .045, h * .06, -0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    poly(ctx, [[-w*.46,-h*.1],[w*.46,-h*.1],[w*.38,-h*.46],[w*.2,-h*.8],[-w*.2,-h*.8],[-w*.38,-h*.46]], car.body);
    poly(ctx, [[-w*.46,-h*.1],[w*.46,-h*.1],[w*.43,-h*.28],[-w*.43,-h*.28]], car.dark);
    poly(ctx, [[-w*.19,-h*.8],[w*.19,-h*.8],[w*.15,-h*.5],[-w*.15,-h*.5]], "#16324a");
    poly(ctx, [[-w*.19,-h*.8],[w*.02,-h*.8],[-w*.04,-h*.5],[-w*.15,-h*.5]], "#7fc4e8");
  }
  // Canopy glass and the driver's helmet, big enough to read at thumbnail size.
  if (car.shape !== "hauler") {
    ctx.fillStyle = "#16324a";
    ctx.beginPath(); ctx.ellipse(lean, -h * 0.68, w * 0.16, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#8fd0f2";
    ctx.beginPath(); ctx.ellipse(lean - w * 0.055, -h * 0.74, w * 0.07, h * 0.1, -0.45, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = car.accent;
  ctx.beginPath(); ctx.arc(lean, -h * (car.shape === "hauler" ? 0.95 : 0.82), w * 0.082, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#10243e";
  ctx.fillRect(lean - w * .082, -h * (car.shape === "hauler" ? 0.95 : 0.82) - h * .04, w * .164, h * .05);
  // Side pods shading the flanks.
  for (const side of [-1, 1]) {
    poly(ctx, [[side * w * .46, -h * .12], [side * w * .38, -h * .46], [side * w * .3, -h * .44], [side * w * .34, -h * .14]], car.dark);
  }
  // Rear wing on struts.
  const wingY = -h * (car.shape === "hauler" ? 1.04 : 0.98);
  ctx.fillStyle = "#14181d";
  ctx.fillRect(-w * .16, wingY + h * .05, w * .045, h * .2);
  ctx.fillRect(w * .115, wingY + h * .05, w * .045, h * .2);
  rounded(ctx, -w * .44, wingY, w * .88, h * .13, w * .02, "#10243e");
  rounded(ctx, -w * .44, wingY, w * .88, h * .045, w * .02, car.body);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.max(9, w * 0.075)}px Arial, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (w > 90) ctx.fillText(car.number || "", 0, wingY + h * .062);
  // Tail lights, diffuser, exhausts, number plate.
  for (const side of [-1, 1]) {
    rounded(ctx, side * w * .3 - w * .09, -h * .4, w * .18, h * .09, w * .02, "#ff2e2e");
    rounded(ctx, side * w * .3 - w * .09, -h * .4, w * .18, h * .035, w * .015, "#ff9a8a");
    ctx.fillStyle = "#39424c";
    ctx.beginPath(); ctx.arc(side * w * .17, -h * .17, w * .042, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0c0f12";
    ctx.beginPath(); ctx.arc(side * w * .17, -h * .17, w * .026, 0, Math.PI * 2); ctx.fill();
  }
  poly(ctx, [[-w*.3,-h*.05],[w*.3,-h*.05],[w*.24,-h*.22],[-w*.24,-h*.22]], "#14181d");
  ctx.strokeStyle = "#39424c"; ctx.lineWidth = Math.max(1, w * .008);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * w * .09, -h * .06); ctx.lineTo(i * w * .075, -h * .21); ctx.stroke();
  }
  if (w > 110) {
    rounded(ctx, -w * .11, -h * .52, w * .22, h * .17, w * .015, "#ffffff");
    ctx.fillStyle = "#10243e";
    ctx.font = `900 ${w * 0.13}px Arial, sans-serif`;
    ctx.fillText(car.number || "", 0, -h * .43);
  }
  ctx.restore();
}

// Side profile for garage cards and the podium.
export function drawSideCar(ctx, x, y, w, car) {
  const h = w * 0.34;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(10,25,40,.3)";
  ctx.beginPath(); ctx.ellipse(0, 0, w * .52, h * .12, 0, 0, Math.PI * 2); ctx.fill();
  if (car.shape === "hauler") {
    poly(ctx, [[-w*.5,-h*.18],[w*.5,-h*.18],[w*.48,-h*.55],[w*.3,-h*.95],[-w*.28,-h*.95],[-w*.48,-h*.6]], car.body);
    poly(ctx, [[-w*.24,-h*.9],[w*.26,-h*.9],[w*.4,-h*.58],[-w*.4,-h*.58]], "#16324a");
  } else if (car.shape === "dart") {
    poly(ctx, [[-w*.52,-h*.16],[w*.54,-h*.2],[w*.3,-h*.42],[w*.02,-h*.72],[-w*.3,-h*.66],[-w*.5,-h*.4]], car.body);
    poly(ctx, [[-w*.24,-h*.64],[w*.0,-h*.7],[w*.2,-h*.44],[-w*.34,-h*.42]], "#16324a");
  } else {
    poly(ctx, [[-w*.52,-h*.16],[w*.52,-h*.18],[w*.34,-h*.46],[w*.08,-h*.82],[-w*.3,-h*.78],[-w*.5,-h*.44]], car.body);
    poly(ctx, [[-w*.26,-h*.74],[w*.05,-h*.78],[w*.24,-h*.48],[-w*.36,-h*.46]], "#16324a");
    poly(ctx, [[-w*.26,-h*.74],[-w*.05,-h*.76],[-w*.16,-h*.46],[-w*.36,-h*.46]], "#7fc4e8");
  }
  poly(ctx, [[-w*.52,-h*.16],[w*.52,-h*.18],[w*.5,-h*.32],[-w*.5,-h*.3]], car.dark);
  // Wing, stripe, wheels.
  ctx.fillStyle = "#10243e";
  ctx.fillRect(-w * .54, -h * .78, w * .2, h * .1);
  ctx.fillRect(-w * .46, -h * .7, w * .05, h * .34);
  ctx.fillStyle = car.accent;
  ctx.fillRect(-w * .5, -h * .42, w * 1.0, h * .07);
  for (const wx of [-w * .34, w * .34]) {
    ctx.fillStyle = "#14181d";
    ctx.beginPath(); ctx.arc(wx, -h * .16, h * .3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#cfd8e0";
    ctx.beginPath(); ctx.arc(wx, -h * .16, h * .15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = car.body;
    ctx.beginPath(); ctx.arc(wx, -h * .16, h * .07, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${h * .42}px Arial, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(car.number || "", -w * .02, -h * .52);
  ctx.restore();
}
