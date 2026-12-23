// Logic tests for Aurora Fjord Kart GP: track geometry, grid slots,
// item rows and the item roll. Run with: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import {
  buildTrack, nearestSample, gridSlot, itemBoxSpots, rollItem, mulberry,
  raceProgress, TRACK_WIDTH,
} from '../game/src/logic.js';

const track = buildTrack();
assert.equal(track.samples.length, 720, 'sample count');
assert.ok(track.length > 5200 && track.length < 7600, `track length ${track.length}`);

// Samples form a closed loop with sane spacing.
for (let i = 0; i < track.samples.length; i += 37) {
  const a = track.samples[i];
  const b = track.samples[(i + 1) % track.samples.length];
  const gap = Math.hypot(b.x - a.x, b.y - a.y);
  assert.ok(gap > 2 && gap < 22, `sample gap ${gap} at ${i}`);
}

// Nearest-sample lookup finds the start line from the start line.
const start = track.samples[0];
const near = nearestSample(track, start.x, start.y, 10);
assert.ok(near.dist < 30, `nearest dist ${near.dist}`);

// Eight grid slots, all behind the line and inside the track width.
const slots = Array.from({ length: 8 }, (_, i) => gridSlot(track, i));
for (const slot of slots) {
  const found = nearestSample(track, slot.x, slot.y, slot.index);
  assert.ok(found.dist < TRACK_WIDTH / 2, `grid slot off track ${found.dist}`);
}
const slotXs = new Set(slots.map((s) => `${Math.round(s.x)},${Math.round(s.y)}`));
assert.equal(slotXs.size, 8, 'grid slots distinct');

// Progress increases around the lap and wraps by lap.
assert.ok(raceProgress(track, 0, 360) > raceProgress(track, 0, 10));
assert.ok(raceProgress(track, 1, 10) > raceProgress(track, 0, 700));

// Item boxes: five rows of three, all on the asphalt.
const boxes = itemBoxSpots(track);
assert.equal(boxes.length, 15);
for (const box of boxes) {
  const found = nearestSample(track, box.x, box.y, box.index);
  assert.ok(found.dist < TRACK_WIDTH / 2, `item box off track ${found.dist}`);
}

// Item roll: leaders rarely get boosts, the tail often does.
function boostShare(position) {
  const rng = mulberry(99);
  let boosts = 0;
  for (let i = 0; i < 4000; i++) {
    if (rollItem(rng, position, 8) === 'boost') boosts++;
  }
  return boosts / 4000;
}
assert.ok(boostShare(8) > boostShare(1) + 0.15, 'tail gets more boosts');
const rng = mulberry(7);
for (let i = 0; i < 500; i++) {
  assert.ok(['boost', 'shield', 'slick', 'surge'].includes(rollItem(rng, 4, 8)));
}

console.log('logic tests passed: track, grid, progress, items');
