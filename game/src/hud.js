// HUD and screens: lap counter, position tower, item slot, minimap,
// title, countdown, results. Drawn in screen space over the world.

import { VIEW_W, VIEW_H, roundRect } from './render.js';

export const ITEM_LABEL = {
  boost: 'AURORA BOOST',
  shield: 'ICE SHIELD',
  slick: 'ICE SLICK',
  surge: 'AURORA SURGE',
};

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(10,32,52,${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,240,205,.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function drawHud(ctx, game, time) {
  const player = game.karts[0];
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Lap counter, top left — big enough to read in a screenshot.
  panel(ctx, 22, 20, 252, 104);
  ctx.fillStyle = '#8ff0cd';
  ctx.font = 'bold 19px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 42, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px Trebuchet MS, sans-serif';
  ctx.fillText(`${Math.min(player.lap, game.totalLaps)}/${game.totalLaps}`, 40, 108);
  ctx.fillStyle = '#cfe8f2';
  ctx.font = 'bold 19px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(formatTime(game.raceTime), 256, 54);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 25px Trebuchet MS, sans-serif';
  ctx.fillText(ordinal(player.position), 256, 104);

  drawTower(ctx, game);
  drawItemSlot(ctx, game, time);
  drawSpeed(ctx, game);
  drawMinimap(ctx, game);

  if (game.banner && game.bannerUntil > time) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px Trebuchet MS, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(10,32,52,.85)';
    ctx.strokeText(game.banner, VIEW_W / 2, 150);
    ctx.fillStyle = '#ffd23d';
    ctx.fillText(game.banner, VIEW_W / 2, 150);
  }
  ctx.restore();
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}

function drawTower(ctx, game) {
  const sorted = [...game.karts].sort((a, b) => a.position - b.position);
  panel(ctx, 22, 140, 196, 26 + sorted.length * 27, 0.66);
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  sorted.forEach((kart, i) => {
    const y = 168 + i * 27;
    ctx.fillStyle = kart.color;
    roundRect(ctx, 36, y - 14, 18, 18, 5);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd23d' : '#eaf6fb';
    ctx.textAlign = 'left';
    ctx.fillText(`${kart.position}. ${kart.name}`, 62, y);
    if (kart.finished) {
      ctx.textAlign = 'right';
      ctx.fillText('FIN', 206, y);
    }
  });
}

function drawItemSlot(ctx, game, time) {
  const player = game.karts[0];
  const x = VIEW_W - 150;
  const y = 20;
  panel(ctx, x, y, 128, 128, 0.8);
  ctx.fillStyle = '#8ff0cd';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ITEM', x + 64, y + 26);
  if (player.item) {
    drawItemIcon(ctx, player.item, x + 64, y + 68, 1.25, time);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Trebuchet MS, sans-serif';
    ctx.fillText(ITEM_LABEL[player.item], x + 64, y + 116);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 3;
    roundRect(ctx, x + 34, y + 40, 60, 52, 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = 'bold 30px Trebuchet MS, sans-serif';
    ctx.fillText('?', x + 64, y + 78);
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.fillText('drive through ?', x + 64, y + 116);
  }
}

export function drawItemIcon(ctx, item, cx, cy, scale = 1, time = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (item === 'boost') {
    ctx.fillStyle = '#ff9f2e';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-1, -4);
    ctx.lineTo(-16, -4);
    ctx.lineTo(-16, 5);
    ctx.lineTo(-1, 5);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-2, -7);
    ctx.lineTo(0, 0);
    ctx.lineTo(-2, 7);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'shield') {
    ctx.fillStyle = '#37b6e8';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(16, -12, 15, 2);
    ctx.quadraticCurveTo(13, 15, 0, 20);
    ctx.quadraticCurveTo(-13, 15, -15, 2);
    ctx.quadraticCurveTo(-16, -12, 0, -18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(-5, -7, 5, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'slick') {
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 12, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 7, -0.25, 0.3, 2.5);
    ctx.stroke();
    ctx.fillStyle = '#37b6e8';
    ctx.beginPath();
    ctx.moveTo(8, -18);
    ctx.quadraticCurveTo(16, -4, 10, 2);
    ctx.quadraticCurveTo(3, -4, 8, -18);
    ctx.fill();
  } else {
    // Aurora surge: a four-point star with ribbons.
    const pulse = 1 + Math.sin(time * 0.01) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(4, -5, 21, 0);
    ctx.quadraticCurveTo(4, 5, 0, 21);
    ctx.quadraticCurveTo(-4, 5, -21, 0);
    ctx.quadraticCurveTo(-4, -5, 0, -21);
    ctx.fill();
    ctx.fillStyle = '#37e0a0';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeed(ctx, game) {
  const player = game.karts[0];
  const kmh = Math.round(Math.abs(player.speed) * 0.42);
  panel(ctx, VIEW_W - 196, VIEW_H - 104, 174, 82, 0.72);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Trebuchet MS, sans-serif';
  ctx.fillText(String(kmh), VIEW_W - 92, VIEW_H - 48);
  ctx.fillStyle = '#8ff0cd';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillText('km/h', VIEW_W - 40, VIEW_H - 48);
  if (player.boost > 0 || player.surge > 0) {
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.fillText('BOOST!', VIEW_W - 40, VIEW_H - 82);
  }
}

function drawMinimap(ctx, game) {
  const x = 22;
  const y = VIEW_H - 218;
  const w = 232;
  const h = 196;
  panel(ctx, x, y, w, h, 0.66);
  const samples = game.track.samples;
  const map = (wx, wy) => [
    x + w / 2 + wx * 0.088,
    y + h / 2 + wy * 0.088,
  ];
  ctx.strokeStyle = '#eaf6fb';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= samples.length; i += 6) {
    const s = samples[i % samples.length];
    const [mx, my] = map(s.x, s.y);
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#46566b';
  ctx.lineWidth = 5;
  ctx.stroke();
  for (const kart of game.karts) {
    const [mx, my] = map(kart.x, kart.y);
    ctx.fillStyle = kart.isPlayer ? '#ffd23d' : kart.color;
    ctx.strokeStyle = '#10202f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(mx, my, kart.isPlayer ? 6 : 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawTitle(ctx, game, time) {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(7,24,42,.62)');
  shade.addColorStop(0.55, 'rgba(7,24,42,.18)');
  shade.addColorStop(1, 'rgba(7,24,42,.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#8ff0cd';
  ctx.fillText('A U R O R A   F J O R D', VIEW_W / 2, 128);
  ctx.font = 'bold 104px Trebuchet MS, sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(10,32,52,.9)';
  ctx.strokeText('KART GP', VIEW_W / 2, 232);
  const titleGrad = ctx.createLinearGradient(340, 140, 940, 240);
  titleGrad.addColorStop(0, '#37e0a0');
  titleGrad.addColorStop(0.5, '#ffffff');
  titleGrad.addColorStop(1, '#ffd23d');
  ctx.fillStyle = titleGrad;
  ctx.fillText('KART GP', VIEW_W / 2, 232);
  ctx.font = 'bold 25px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#eaf6fb';
  ctx.fillText('8 karts · 3 laps · item boxes · cross the finish first', VIEW_W / 2, 282);

  const pulse = 1 + Math.sin(time * 0.005) * 0.02;
  ctx.save();
  ctx.translate(VIEW_W / 2, 512);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e23b3b';
  roundRect(ctx, -168, -38, 336, 76, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  roundRect(ctx, -168, -38, 336, 76, 18);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px Trebuchet MS, sans-serif';
  ctx.fillText('START RACE', 0, 13);
  ctx.restore();

  panel(ctx, VIEW_W / 2 - 430, 578, 860, 104, 0.72);
  ctx.fillStyle = '#eaf6fb';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillText('Drive: W A S D / arrow keys (or hold mouse to steer)   ·   Item: SPACE / click', VIEW_W / 2, 618);
  ctx.font = '19px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#bfe3f2';
  ctx.fillText('Drift with SHIFT for a mini-boost · R restart · M mute · grab ? boxes for boost, shield, slicks and aurora surge', VIEW_W / 2, 652);
  ctx.restore();
}

export function drawCountdown(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  const n = Math.ceil(game.countdown);
  const label = game.countdown <= 0 ? 'GO!' : String(n);
  ctx.font = 'bold 150px Trebuchet MS, sans-serif';
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(10,32,52,.88)';
  ctx.strokeText(label, VIEW_W / 2, 330);
  ctx.fillStyle = label === 'GO!' ? '#37e0a0' : '#ffd23d';
  ctx.fillText(label, VIEW_W / 2, 330);
  ctx.font = 'bold 27px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Aurora Fjord Kart GP — 3 laps, finish first!', VIEW_W / 2, 392);
  ctx.restore();
}

export function drawResults(ctx, game, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,24,42,.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const player = game.karts[0];
  const won = player.position === 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Trebuchet MS, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,32,52,.9)';
  const headline = won ? 'YOU WIN!' : `FINISHED ${ordinal(player.position)}`;
  ctx.strokeText(headline, VIEW_W / 2, 138);
  ctx.fillStyle = won ? '#ffd23d' : '#ffffff';
  ctx.fillText(headline, VIEW_W / 2, 138);
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#8ff0cd';
  ctx.fillText(won
    ? 'First across the finish line — Aurora Fjord champion!'
    : 'The aurora favours the bold — run it back and take the crown.', VIEW_W / 2, 182);

  const sorted = [...game.karts].sort((a, b) => a.position - b.position);
  panel(ctx, VIEW_W / 2 - 300, 214, 600, 54 + sorted.length * 42, 0.86);
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  sorted.forEach((kart, i) => {
    const y = 258 + i * 42;
    ctx.fillStyle = kart.color;
    roundRect(ctx, VIEW_W / 2 - 268, y - 24, 30, 30, 8);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd23d' : '#eaf6fb';
    ctx.textAlign = 'left';
    ctx.fillText(`${kart.position}.  ${kart.name}${kart.isPlayer ? '  (you)' : ''}`, VIEW_W / 2 - 224, y);
    ctx.textAlign = 'right';
    ctx.fillText(kart.finishTime ? formatTime(kart.finishTime) : '—', VIEW_W / 2 + 268, y);
  });

  const pulse = 1 + Math.sin(time * 0.005) * 0.02;
  ctx.save();
  ctx.translate(VIEW_W / 2, 648);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e23b3b';
  roundRect(ctx, -150, -32, 300, 64, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  roundRect(ctx, -150, -32, 300, 64, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.fillText('RACE AGAIN', 0, 11);
  ctx.restore();
  ctx.restore();
}
