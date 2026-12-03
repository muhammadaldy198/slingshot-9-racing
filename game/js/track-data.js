// track-data.js — the three circuits, the three cars, and segment building.
// Every sharp corner carries one decision gate: brake on the inside line for
// grip, or swing wide through the outside line for a slingshot boost.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2100;
export const TOTAL_LAPS = 3;

export const CARS = [
  { id: "wedge", name: "KESTREL WEDGE", number: "9", body: "#ffc400", dark: "#8a5a00",
    accent: "#ffffff", shape: "wedge", topSpeed: 0.96, grip: 0.92, boost: 1.0,
    blurb: "Balanced. Loves the sling line." },
  { id: "dart", name: "PIKE DART", number: "4", body: "#e83a30", dark: "#7c1712",
    accent: "#ffffff", shape: "dart", topSpeed: 1.05, grip: 0.78, boost: 0.9,
    blurb: "Fastest straight. Slides if you brake late." },
  { id: "hauler", name: "MULE HAULER", number: "7", body: "#12a5a0", dark: "#075f5c",
    accent: "#ffe9a8", shape: "hauler", topSpeed: 0.9, grip: 1.08, boost: 1.12,
    blurb: "Grips like glue. Boosts hardest of all." },
];

export const RIVAL_FIELD = [
  { name: "VESK", body: "#e83a30", dark: "#7c1712", accent: "#ffffff", shape: "dart", pace: 0.985 },
  { name: "MARA", body: "#7b4fd3", dark: "#3d2370", accent: "#ffd7ff", shape: "wedge", pace: 0.972 },
  { name: "OTTO", body: "#12a5a0", dark: "#075f5c", accent: "#ffe9a8", shape: "hauler", pace: 0.96 },
  { name: "JUNE", body: "#ff7a1a", dark: "#8a3c00", accent: "#ffffff", shape: "wedge", pace: 0.948 },
  { name: "PIKE", body: "#2f7fe0", dark: "#123f73", accent: "#ffffff", shape: "dart", pace: 0.936 },
  { name: "SABLE", body: "#263238", dark: "#0d1418", accent: "#ffc400", shape: "wedge", pace: 0.924 },
  { name: "RUNE", body: "#f2f4f6", dark: "#8b98a3", accent: "#e83a30", shape: "hauler", pace: 0.912 },
];

// sections: [segments, curve, hill] — curve sign: + bends right, - bends left.
export const TRACKS = [
  {
    id: "alpine-nine", name: "ALPINE 9", tagline: "Snow ridge · 4 decision gates",
    sky: ["#2f7fe0", "#79c7ee", "#dff4ff"], far: "#7fa8c9", near: "#3e6b8f",
    groundA: "#eef6fb", groundB: "#dcecf5", tree: "#14532d", trunk: "#5b3a1e",
    sections: [
      [18, 0, 0], [22, 2, 10], [14, 0, -6], [26, -5, 14], [12, 0, 0],
      [24, 4.4, -12], [20, -3, 8], [20, 3, -8], [16, 0, 6], [26, 5, 16],
      [18, -2, -20], [24, -4.4, 4], [22, 0, -4],
    ],
    map: [[.18,.82],[.42,.86],[.62,.78],[.78,.62],[.84,.42],[.72,.26],[.5,.3],[.36,.16],[.2,.24],[.14,.44],[.3,.56],[.18,.82]],
  },
  {
    id: "canyon-switch", name: "CANYON SWITCH", tagline: "Red rock shelves · 4 decision gates",
    sky: ["#3a6fd8", "#8fd0f2", "#ffe3b3"], far: "#c96f4a", near: "#8f3f24",
    groundA: "#e8b07a", groundB: "#dda066", tree: "#2e6b34", trunk: "#6b4423",
    sections: [
      [16, 0, 4], [24, -4.6, 12], [14, 0, -10], [24, 4.8, 8], [12, 0, 0],
      [22, -3.4, -14], [22, 3.4, 10], [16, 0, 0], [26, -5, 16], [16, 2, -18],
      [24, 4.6, 2], [20, 0, -6],
    ],
    map: [[.16,.78],[.4,.84],[.66,.8],[.84,.64],[.7,.48],[.44,.54],[.22,.42],[.3,.2],[.56,.14],[.8,.26],[.72,.78],[.16,.78]],
  },
  {
    id: "harbour-loop", name: "HARBOUR LOOP", tagline: "Dawn quayside · 3 decision gates",
    sky: ["#274b8f", "#6fb7dd", "#ffe9c9"], far: "#5d84a6", near: "#2c4f6e",
    groundA: "#9fd8c9", groundB: "#8ccbb9", tree: "#17604a", trunk: "#54402a",
    sections: [
      [20, 0, 0], [24, 4.2, 6], [16, 0, -4], [22, -3, 10], [22, 3, -6],
      [14, 0, 0], [26, -4.8, 12], [18, 0, -14], [24, 4.6, 8], [22, -2, -8],
      [20, 0, 0],
    ],
    map: [[.2,.84],[.52,.88],[.8,.76],[.86,.5],[.66,.34],[.42,.44],[.24,.3],[.18,.52],[.36,.66],[.2,.84]],
  },
];

function easeInOut(a, b, t) { return a + (b - a) * (t * t * (3 - 2 * t)); }

export function buildTrackSegments(track) {
  const segments = [];
  let y = 0;
  const addSegment = (curve, y1, y2) => {
    const index = segments.length;
    segments.push({
      index, curve, gate: null, sprites: [],
      p1: { world: { x: 0, y: y1, z: index * SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y2, z: (index + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
      color: Math.floor(index / 3) % 2 === 0 ? "light" : "dark",
    });
  };
  for (const [length, curve, hill] of track.sections) {
    const startY = y, endY = y + hill * SEGMENT_LENGTH * 0.32;
    const enter = Math.floor(length / 3), hold = Math.floor(length / 3), leave = length - enter - hold;
    for (let n = 0; n < enter; n++) addSegment(easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / length), easeInOut(startY, endY, (n + 1) / length));
    for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / length), easeInOut(startY, endY, (enter + n + 1) / length));
    for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / length), easeInOut(startY, endY, (enter + hold + n + 1) / length));
    y = endY;
    // A decision gate stands at the mouth of every sharp corner.
    if (Math.abs(curve) >= 4) {
      const gateIndex = segments.length - length + Math.floor(length / 3);
      segments[gateIndex].gate = { curveSign: Math.sign(curve), takenLap: -1 };
    }
  }
  // Close the loop's height so the finish straight meets the start.
  const drop = y / segments.length;
  segments.forEach((s, i) => { s.p1.world.y -= drop * i; s.p2.world.y -= drop * (i + 1); });
  decorateSegments(segments);
  return segments;
}

function decorateSegments(segments) {
  segments.forEach((s, i) => {
    if (i % 4 === 0) s.sprites.push({ kind: "pine", offset: -2.6 - (i % 3) * 0.55, scale: 1 + (i % 5) * 0.12 });
    if (i % 4 === 2) s.sprites.push({ kind: "pine", offset: 2.7 + (i % 4) * 0.5, scale: 0.9 + (i % 4) * 0.14 });
    if (i % 17 === 8) s.sprites.push({ kind: "rock", offset: i % 34 === 8 ? -3.4 : 3.4, scale: 1 });
    if (s.gate) {
      const inside = s.gate.curveSign;
      s.sprites.push({ kind: "gate-arch", offset: 0, scale: 1, curveSign: inside });
    }
  });
  // Warning signs stand seven segments before each gate so the choice is
  // readable in time to commit to a line.
  segments.forEach((s, i) => {
    if (!s.gate) return;
    const warn = segments[(i - 7 + segments.length) % segments.length];
    warn.sprites.push({ kind: "sign-brake", offset: s.gate.curveSign * 1.26, scale: 1 });
    warn.sprites.push({ kind: "sign-sling", offset: -s.gate.curveSign * 1.26, scale: 1 });
  });
  segments[2].sprites.push({ kind: "finish-gantry", offset: 0, scale: 1 });
}

export function segmentAt(segments, z) {
  const n = segments.length;
  return segments[Math.floor(z / SEGMENT_LENGTH) % n < 0
    ? (Math.floor(z / SEGMENT_LENGTH) % n) + n
    : Math.floor(z / SEGMENT_LENGTH) % n];
}

export function trackLengthOf(segments) { return segments.length * SEGMENT_LENGTH; }
