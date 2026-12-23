// Aurora Fjord Kart GP — pure track maths shared by the game and tests.
// The circuit is a closed Catmull-Rom spline through hand-placed control
// points shaped like a fjord shoreline: a long start straight along the
// water, a hairpin around the lighthouse rock, an S-bend through the pine
// forest and a fast sweeper back past the grandstand.

export const TRACK_POINTS = [
  [0, -760], [520, -800], [980, -640], [1120, -300], [900, -60],
  [980, 260], [720, 520], [300, 430], [60, 650], [-380, 760],
  [-820, 620], [-1020, 260], [-840, -40], [-1080, -380], [-760, -680],
  [-360, -560],
];

export const TRACK_WIDTH = 196;
export const SAMPLE_COUNT = 720;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const seg = Math.floor((i / SAMPLE_COUNT) * n);
    const t = ((i / SAMPLE_COUNT) * n) - seg;
    const p = catmull(
      pts[(seg - 1 + n) % n], pts[seg % n],
      pts[(seg + 1) % n], pts[(seg + 2) % n], t,
    );
    samples.push({ x: p[0], y: p[1], arc: 0, angle: 0, curve: 0 });
  }
  let length = 0;
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % SAMPLE_COUNT];
    a.arc = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const prev = samples[(i - 4 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const next = samples[(i + 4) % SAMPLE_COUNT];
    const here = samples[i];
    here.angle = Math.atan2(next.y - prev.y, next.x - prev.x);
    const a1 = Math.atan2(here.y - prev.y, here.x - prev.x);
    const a2 = Math.atan2(next.y - here.y, next.x - here.x);
    here.curve = Math.abs(angleDelta(a2, a1));
  }
  return { samples, length };
}

export function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function sampleAt(track, index) {
  const n = track.samples.length;
  return track.samples[((index % n) + n) % n];
}

// Find the nearest centre-line sample near a kart's last known index.
// Searching a window keeps it cheap and stops a kart beside a parallel
// stretch of track from snapping its progress to the wrong straight.
export function nearestSample(track, x, y, hint) {
  const n = track.samples.length;
  let best = hint;
  let bestDist = Infinity;
  for (let off = -40; off <= 40; off++) {
    const idx = ((hint + off) % n + n) % n;
    const s = track.samples[idx];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestDist) { bestDist = d; best = idx; }
  }
  return { index: best, dist: Math.sqrt(bestDist) };
}

export function lateralOffset(track, index, x, y) {
  const s = sampleAt(track, index);
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return (x - s.x) * nx + (y - s.y) * ny;
}

// Total race progress in world units. The start line sits at sample 0 and
// the grid behind it, so progress starts slightly negative and the first
// crossing of arc 0 begins lap 1 properly.
export function raceProgress(track, lap, index) {
  return lap * track.length + sampleAt(track, index).arc;
}

export function gridSlot(track, slot) {
  // Two columns, staggered rows behind the start line.
  const row = Math.floor(slot / 2);
  const col = slot % 2 === 0 ? -44 : 44;
  const back = 46 + row * 74 + (slot % 2) * 30;
  const idx = Math.round(track.samples.length -
    (back / track.length) * track.samples.length);
  const s = sampleAt(track, idx);
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  return {
    x: s.x + nx * col,
    y: s.y + ny * col,
    angle: s.angle,
    index: ((idx % track.samples.length) + track.samples.length) %
      track.samples.length,
  };
}

export function itemBoxSpots(track) {
  const spots = [];
  const rows = [70, 210, 350, 490, 625];
  for (const base of rows) {
    for (const lat of [-56, 0, 56]) {
      const s = sampleAt(track, base);
      spots.push({
        x: s.x - Math.sin(s.angle) * lat,
        y: s.y + Math.cos(s.angle) * lat,
        index: base,
        taken: 0,
      });
    }
  }
  return spots;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ITEMS = ['boost', 'shield', 'slick', 'surge'];

export function rollItem(rng, position, fieldSize) {
  // Leaders get defensive tools, the back of the field gets speed.
  const r = rng();
  const backness = fieldSize > 1 ? (position - 1) / (fieldSize - 1) : 0;
  if (r < 0.18 + backness * 0.34) return 'boost';
  if (r < 0.42 + backness * 0.2) return 'surge';
  if (r < 0.72) return 'shield';
  return 'slick';
}
