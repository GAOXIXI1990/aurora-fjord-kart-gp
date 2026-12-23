// Canvas rendering for Aurora Fjord Kart GP: a snowy fjord circuit seen
// from above, aurora light rippling on the frozen inlet, pine forest,
// grandstand, and chunky hand-drawn karts with drivers.

import { TRACK_WIDTH, sampleAt, mulberry } from './logic.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const TREES = (() => {
  const rng = mulberry(20261223);
  const trees = [];
  for (let i = 0; i < 420; i++) {
    trees.push({
      x: -1750 + rng() * 3500,
      y: -1350 + rng() * 2700,
      s: 0.7 + rng() * 1.1,
      tone: rng(),
    });
  }
  return trees;
})();

const SNOW_DOTS = (() => {
  const rng = mulberry(777);
  return Array.from({ length: 260 }, () => ({
    x: -1700 + rng() * 3400,
    y: -1300 + rng() * 2600,
    r: 2 + rng() * 7,
  }));
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawWorld(ctx, game, time) {
  const cam = game.camera;
  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);

  // Frozen fjord ground: pale ice with aurora sheen bands.
  const grad = ctx.createLinearGradient(-1700, -1300, 1700, 1400);
  grad.addColorStop(0, '#e8f4f6');
  grad.addColorStop(0.45, '#cfe8ee');
  grad.addColorStop(1, '#b9dbe8');
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - VIEW_W / 2 - 40, cam.y - VIEW_H / 2 - 40, VIEW_W + 80, VIEW_H + 80);

  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#37e0a0', '#7c5cff', '#2fb9e8', '#37e0a0', '#ff7ad9'][i];
    ctx.beginPath();
    const baseY = -1050 + i * 520 + Math.sin(time * 0.0004 + i) * 26;
    ctx.moveTo(-1750, baseY);
    for (let x = -1750; x <= 1750; x += 175) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.0022 + i * 1.7 + time * 0.0006) * 90);
    }
    ctx.lineTo(1750, baseY + 190);
    ctx.lineTo(-1750, baseY + 190);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Ice cracks and snow sparkle.
  ctx.strokeStyle = 'rgba(120,170,195,.45)';
  ctx.lineWidth = 2;
  for (const d of SNOW_DOTS) {
    if (Math.abs(d.x - cam.x) > 760 || Math.abs(d.y - cam.y) > 460) continue;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawTrack(ctx, game);
  drawScenery(ctx, game, time);
  drawItemBoxes(ctx, game, time);
  drawSlicks(ctx, game);
  for (const kart of game.karts) drawKart(ctx, kart, time);
  drawParticles(ctx, game);
  ctx.restore();
}

function trackPath(ctx, track, widthScale = 1) {
  const samples = track.samples;
  ctx.beginPath();
  for (let i = 0; i <= samples.length; i += 3) {
    const s = samples[i % samples.length];
    const nx = -Math.sin(s.angle) * (TRACK_WIDTH / 2) * widthScale;
    const ny = Math.cos(s.angle) * (TRACK_WIDTH / 2) * widthScale;
    if (i === 0) ctx.moveTo(s.x + nx, s.y + ny);
    else ctx.lineTo(s.x + nx, s.y + ny);
  }
  for (let i = samples.length; i >= 0; i -= 3) {
    const s = samples[i % samples.length];
    const nx = -Math.sin(s.angle) * (TRACK_WIDTH / 2) * widthScale;
    const ny = Math.cos(s.angle) * (TRACK_WIDTH / 2) * widthScale;
    ctx.lineTo(s.x - nx, s.y - ny);
  }
  ctx.closePath();
}

function drawTrack(ctx, game) {
  const track = game.track;
  // Snow bank shadow, then kerb ring, then asphalt.
  ctx.save();
  ctx.translate(10, 14);
  trackPath(ctx, track, 1.16);
  ctx.fillStyle = 'rgba(90,130,155,.35)';
  ctx.fill();
  ctx.restore();

  trackPath(ctx, track, 1.13);
  ctx.fillStyle = '#f4f8f9';
  ctx.fill();

  // Red and white kerbs as alternating dashes along both edges.
  const samples = track.samples;
  for (let i = 0; i < samples.length; i += 6) {
    const s = samples[i];
    const next = samples[(i + 6) % samples.length];
    ctx.strokeStyle = (i / 6) % 2 === 0 ? '#e23b3b' : '#ffffff';
    ctx.lineWidth = 15;
    for (const side of [1, -1]) {
      const off = (TRACK_WIDTH / 2 + 4) * side;
      ctx.beginPath();
      ctx.moveTo(s.x - Math.sin(s.angle) * off, s.y + Math.cos(s.angle) * off);
      ctx.lineTo(next.x - Math.sin(next.angle) * off, next.y + Math.cos(next.angle) * off);
      ctx.stroke();
    }
  }

  trackPath(ctx, track, 1);
  const asphalt = ctx.createLinearGradient(-1200, -900, 1200, 900);
  asphalt.addColorStop(0, '#3d4a5c');
  asphalt.addColorStop(0.5, '#46566b');
  asphalt.addColorStop(1, '#37455a');
  ctx.fillStyle = asphalt;
  ctx.fill();

  // Centre dashes.
  ctx.strokeStyle = 'rgba(255,235,160,.75)';
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 30]);
  ctx.beginPath();
  for (let i = 0; i <= samples.length; i += 4) {
    const s = samples[i % samples.length];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  drawStartLine(ctx, game);
  drawGridSlots(ctx, game);
}

function drawStartLine(ctx, game) {
  const s = sampleAt(game.track, 0);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const cols = 8;
  const cellW = TRACK_WIDTH / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#101820' : '#ffffff';
      ctx.fillRect(-13 + r * 13, -TRACK_WIDTH / 2 + c * cellW, 13, cellW);
    }
  }
  ctx.restore();
}

function drawGridSlots(ctx, game) {
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 3;
  for (const slot of game.gridSlots) {
    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.rotate(slot.angle);
    ctx.strokeRect(-26, -19, 52, 38);
    ctx.restore();
  }
}

function drawScenery(ctx, game, time) {
  const cam = game.camera;
  // Pine trees, kept off the asphalt by a distance check done at build.
  for (const tree of TREES) {
    if (Math.abs(tree.x - cam.x) > 780 || Math.abs(tree.y - cam.y) > 480) continue;
    let onTrack = false;
    for (let i = 0; i < game.track.samples.length; i += 24) {
      const s = game.track.samples[i];
      if ((s.x - tree.x) ** 2 + (s.y - tree.y) ** 2 < 170 ** 2) { onTrack = true; break; }
    }
    if (onTrack) continue;
    drawPine(ctx, tree);
  }
  drawGrandstand(ctx, game, time);
  drawLighthouse(ctx, game, time);
}

function drawPine(ctx, tree) {
  const s = tree.s;
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.fillStyle = 'rgba(80,120,145,.3)';
  ctx.beginPath();
  ctx.ellipse(6 * s, 10 * s, 20 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-3 * s, 4 * s, 6 * s, 10 * s);
  const greens = ['#175c43', '#1d7050', '#25855e'];
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = greens[layer];
    const w = (30 - layer * 7) * s;
    const y = (8 - layer * 15) * s;
    ctx.beginPath();
    ctx.moveTo(-w, y);
    ctx.lineTo(w, y);
    ctx.lineTo(0, y - 26 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath();
  ctx.moveTo(-7 * s, -34 * s);
  ctx.lineTo(7 * s, -34 * s);
  ctx.lineTo(0, -48 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGrandstand(ctx, game, time) {
  const s = sampleAt(game.track, 26);
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  const gx = s.x + nx * -235;
  const gy = s.y + ny * -235;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(s.angle);
  ctx.fillStyle = 'rgba(80,120,145,.35)';
  roundRect(ctx, -168, -52, 340, 112, 12);
  ctx.fill();
  ctx.fillStyle = '#274b6d';
  roundRect(ctx, -176, -64, 340, 112, 12);
  ctx.fill();
  ctx.fillStyle = '#f2b33d';
  ctx.fillRect(-176, -64, 340, 18);
  ctx.fillStyle = '#17324e';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AURORA FJORD GRAND PRIX', -6, -50);
  const rng = mulberry(42);
  const colors = ['#ff5d5d', '#ffd23d', '#4dd0e1', '#b388ff', '#81c784', '#ffffff'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 34; i++) {
      const bob = Math.sin(time * 0.006 + i * 1.3 + row) * 2;
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.beginPath();
      ctx.arc(-158 + i * 9.4, -28 + row * 19 + bob, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLighthouse(ctx, game, time) {
  const s = sampleAt(game.track, 150);
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  const lx = s.x + nx * 250;
  const ly = s.y + ny * 250;
  ctx.save();
  ctx.translate(lx, ly);
  const beam = 0.35 + Math.sin(time * 0.0012) * 0.3;
  ctx.fillStyle = 'rgba(255,240,170,.28)';
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.lineTo(Math.cos(beam) * 340, -72 + Math.sin(beam) * 340);
  ctx.lineTo(Math.cos(beam + 0.22) * 340, -72 + Math.sin(beam + 0.22) * 340);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8fa9b8';
  ctx.beginPath();
  ctx.ellipse(0, 26, 62, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e23b3b' : '#ffffff';
    const w = 34 - i * 3;
    ctx.fillRect(-w / 2, 22 - (i + 1) * 19, w, 19);
  }
  ctx.fillStyle = '#17324e';
  ctx.fillRect(-15, -92, 30, 20);
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath();
  ctx.arc(0, -82, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawItemBoxes(ctx, game, time) {
  for (const box of game.itemBoxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(time * 0.005 + box.index) * 4;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(time * 0.002 + box.index) * 0.18);
    ctx.fillStyle = 'rgba(20,40,60,.3)';
    ctx.beginPath();
    ctx.ellipse(3, 22 - bob, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createLinearGradient(-19, -19, 19, 19);
    g.addColorStop(0, '#7df0c8');
    g.addColorStop(0.5, '#37b6e8');
    g.addColorStop(1, '#7c5cff');
    ctx.fillStyle = g;
    roundRect(ctx, -19, -19, 38, 38, 9);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, -19, -19, 38, 38, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 27px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

function drawSlicks(ctx, game) {
  for (const slick of game.slicks) {
    ctx.save();
    ctx.translate(slick.x, slick.y);
    ctx.fillStyle = 'rgba(30,60,90,.55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 19, slick.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,230,255,.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 12, slick.angle, 0.4, 2.4);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawKart(ctx, kart, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Soft shadow first, unrotated offset.
  ctx.fillStyle = 'rgba(15,35,55,.35)';
  ctx.beginPath();
  ctx.ellipse(5, 9, 30, 18, kart.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(kart.angle + (kart.spin > 0 ? kart.spinAngle : 0));

  if (kart.boost > 0 || kart.surge > 0) {
    const flame = 26 + Math.sin(time * 0.05 + kart.number) * 9;
    const fg = ctx.createLinearGradient(-24, 0, -24 - flame, 0);
    fg.addColorStop(0, '#fff3b0');
    fg.addColorStop(0.45, '#ff9f2e');
    fg.addColorStop(1, 'rgba(255,70,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-22, -9);
    ctx.lineTo(-24 - flame, 0);
    ctx.lineTo(-22, 9);
    ctx.closePath();
    ctx.fill();
  }

  // Wheels.
  ctx.fillStyle = '#141a22';
  for (const [wx, wy] of [[15, -17], [15, 17], [-16, -18], [-16, 18]]) {
    roundRect(ctx, wx - 8, wy - 5, 16, 10, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#cfd8e3';
  for (const [wx, wy] of [[15, -17], [15, 17], [-16, -18], [-16, 18]]) {
    ctx.beginPath();
    ctx.arc(wx, wy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body with nose, side pods and rear wing.
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(28, -13, 12, -15);
  ctx.lineTo(-14, -16);
  ctx.quadraticCurveTo(-26, -14, -26, 0);
  ctx.quadraticCurveTo(-26, 14, -14, 16);
  ctx.lineTo(12, 15);
  ctx.quadraticCurveTo(28, 13, 30, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.beginPath();
  ctx.ellipse(10, -6, 15, 5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.fillRect(-30, -20, 8, 40);
  ctx.fillRect(18, -5, 12, 10);

  // Seat and driver.
  ctx.fillStyle = '#1c2733';
  roundRect(ctx, -14, -11, 20, 22, 7);
  ctx.fill();
  ctx.fillStyle = kart.accent;
  ctx.beginPath();
  ctx.arc(-3, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kart.helmet;
  ctx.beginPath();
  ctx.arc(1, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10202f';
  ctx.beginPath();
  ctx.ellipse(6.5, 0, 4.6, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath();
  ctx.ellipse(3, -4.5, 4.4, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Number roundel on the nose.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(20, 0, 7.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17324e';
  ctx.font = 'bold 10px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.number), 20, 0.5);

  if (kart.shield > 0 || kart.surge > 0) {
    ctx.strokeStyle = kart.surge > 0 ? 'rgba(255,210,61,.95)' : 'rgba(110,220,255,.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 37 + Math.sin(time * 0.01) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = kart.surge > 0 ? 'rgba(255,210,61,.14)' : 'rgba(110,220,255,.14)';
    ctx.fill();
  }
  ctx.restore();

  if (kart.isPlayer) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 52 + Math.sin(time * 0.006) * 3);
    ctx.fillStyle = '#ffd23d';
    ctx.strokeStyle = '#17324e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-11, -4);
    ctx.lineTo(11, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export { roundRect };
