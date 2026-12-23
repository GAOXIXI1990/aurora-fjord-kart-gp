// Aurora Fjord Kart GP — race simulation and input.
// Eight karts on a fjord circuit: the player plus seven AI rivals who
// follow the racing line, grab item boxes, drop slicks and rubber-band
// gently so the pack stays honest. Three laps, first across the line wins.

import {
  buildTrack, nearestSample, lateralOffset, raceProgress, gridSlot,
  itemBoxSpots, rollItem, mulberry, angleDelta, sampleAt, TRACK_WIDTH,
} from './logic.js';
import { drawWorld, VIEW_W, VIEW_H } from './render.js';
import { drawHud, drawTitle, drawCountdown, drawResults, ordinal } from './hud.js';
import { KartAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seed = Number(params.get('seed') || 1);

const RACERS = [
  { name: 'YOU', color: '#e23b3b', accent: '#ffd23d', helmet: '#ffffff' },
  { name: 'FREYA', color: '#37b6e8', accent: '#ffffff', helmet: '#ffd23d' },
  { name: 'BJORN', color: '#37e0a0', accent: '#17324e', helmet: '#e23b3b' },
  { name: 'SIGRID', color: '#b388ff', accent: '#ffffff', helmet: '#37e0a0' },
  { name: 'LEIF', color: '#ff9f2e', accent: '#17324e', helmet: '#ffffff' },
  { name: 'ASTRID', color: '#ff7ad9', accent: '#ffffff', helmet: '#7c5cff' },
  { name: 'EINAR', color: '#4dd0e1', accent: '#e23b3b', helmet: '#17324e' },
  { name: 'INGRID', color: '#ffd23d', accent: '#e23b3b', helmet: '#37b6e8' },
];

const MAX_SPEED = 430;
const audio = new KartAudio();

class Game {
  constructor() {
    this.track = buildTrack();
    this.totalLaps = 3;
    this.rng = mulberry(1000 + seed);
    this.gridSlots = RACERS.map((_, i) => gridSlot(this.track, i));
    this.reset();
    this.phase = shotMode ? 'race' : 'title';
    if (shotMode) this.stageShot(shotMode);
  }

  reset() {
    this.karts = RACERS.map((racer, i) => {
      const slot = this.gridSlots[i];
      return {
        ...racer,
        number: i + 1,
        isPlayer: i === 0,
        x: slot.x, y: slot.y, angle: slot.angle,
        speed: 0, index: slot.index, lap: 1, crossedStart: false,
        progress: raceProgress(this.track, 0, slot.index) - this.track.length,
        position: i + 1, item: null, itemTimer: 0,
        boost: 0, shield: 0, surge: 0, spin: 0, spinAngle: 0,
        drift: 0, driftCharge: 0, finished: false, finishTime: null,
        skill: 0.9 + this.rng() * 0.13,
        lane: (this.rng() - 0.5) * 110,
        laneTimer: 2 + this.rng() * 4,
        aiItemDelay: 0,
      };
    });
    this.itemBoxes = itemBoxSpots(this.track);
    this.slicks = [];
    this.particles = [];
    this.raceTime = 0;
    this.countdown = 3.2;
    this.banner = '';
    this.bannerUntil = 0;
    this.camera = { x: this.karts[0].x, y: this.karts[0].y };
    this.updatePositions();
  }

  startRace() {
    this.reset();
    this.phase = 'countdown';
    this.countdown = 3.2;
    this.lastBeep = 4;
    audio.ensure();
  }

  stageShot(shot) {
    // Deterministic poses for screenshots: real game state, arranged so
    // each frame shows the track, karts, items, lap counter and finish.
    this.phase = 'race';
    const place = (kart, index, lat, speed) => {
      const s = sampleAt(this.track, index);
      kart.x = s.x - Math.sin(s.angle) * lat;
      kart.y = s.y + Math.cos(s.angle) * lat;
      kart.angle = s.angle;
      kart.index = index;
      kart.speed = speed;
      kart.crossedStart = true;
    };
    if (shot === 'grid') {
      this.phase = 'countdown';
      this.countdown = 2.4;
      this.karts.forEach((kart, i) => {
        const slot = this.gridSlots[i];
        kart.x = slot.x; kart.y = slot.y; kart.angle = slot.angle;
        kart.index = slot.index; kart.lap = 1;
      });
      // Camera pulled back toward the item row so boxes show too.
      const s = sampleAt(this.track, 34);
      this.camera = { x: s.x - 190, y: s.y + 55 };
    } else if (shot === 'race') {
      this.raceTime = 74.6;
      const order = [0, 1, 2, 3, 4, 5, 6, 7];
      order.forEach((kartIdx, i) => {
        const kart = this.karts[kartIdx];
        place(kart, 300 - i * 7, [-38, 34, -6, 52, -58, 12, -30, 44][i], 395 - i * 6);
        kart.lap = 2;
      });
      this.karts[0].item = 'boost';
      this.karts[0].boost = 1.2;
      this.karts[1].shield = 4;
      this.banner = 'LAP 2/3';
      this.bannerUntil = performance.now() + 60000;
      this.camera = { x: this.karts[0].x, y: this.karts[0].y };
    } else if (shot === 'item') {
      this.raceTime = 121.3;
      this.karts.forEach((kart, i) => {
        place(kart, 486 - i * 8, [-44, 30, 58, -12, -62, 8, 48, -34][i], 380 - i * 5);
        kart.lap = 3;
      });
      this.karts[0].item = 'surge';
      this.karts[0].surge = 2.4;
      this.karts[2].shield = 5;
      const s = sampleAt(this.track, 470);
      this.slicks.push({ x: s.x, y: s.y, angle: s.angle, owner: 3, age: 2 });
      const s2 = sampleAt(this.track, 458);
      this.slicks.push({ x: s2.x + 30, y: s2.y - 20, angle: s2.angle, owner: 1, age: 3 });
      this.banner = 'FINAL LAP!';
      this.bannerUntil = performance.now() + 60000;
      this.camera = { x: this.karts[0].x, y: this.karts[0].y };
    } else if (shot === 'finish') {
      this.raceTime = 168.4;
      this.karts.forEach((kart, i) => {
        place(kart, 716 - i * 9, [-20, 38, -52, 14, 58, -34, 26, -8][i], 410 - i * 7);
        kart.lap = 3;
      });
      this.karts[0].x = sampleAt(this.track, 4).x;
      this.karts[0].y = sampleAt(this.track, 4).y;
      this.karts[0].index = 4;
      this.karts[0].lap = 4;
      this.karts[0].finished = true;
      this.karts[0].finishTime = 168.4;
      this.karts.forEach((kart, i) => {
        if (i > 0) kart.finishTime = 168.4 + i * 2.7;
      });
      this.karts[0].boost = 0.8;
      this.phase = 'finished';
      this.camera = { x: this.karts[0].x - 40, y: this.karts[0].y };
      for (let i = 0; i < 90; i++) this.spawnConfetti(this.karts[0]);
    }
    this.karts.forEach((kart) => {
      kart.progress = raceProgress(this.track, kart.lap - 1, kart.index);
    });
    this.updatePositions();
    if (shot === 'finish') this.karts[0].position = 1;
  }

  spawnConfetti(kart) {
    const colors = ['#ffd23d', '#37e0a0', '#ff7ad9', '#37b6e8', '#ffffff'];
    this.particles.push({
      x: kart.x + (this.rng() - 0.5) * 260,
      y: kart.y - 60 - this.rng() * 160,
      vx: (this.rng() - 0.5) * 60,
      vy: 40 + this.rng() * 90,
      size: 3 + this.rng() * 4,
      color: colors[Math.floor(this.rng() * colors.length)],
      life: 2.4, maxLife: 2.4,
    });
  }

  showBanner(text, seconds = 2.2) {
    this.banner = text;
    this.bannerUntil = performance.now() + seconds * 1000;
  }

  updatePositions() {
    const sorted = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    sorted.forEach((kart, i) => { kart.position = i + 1; });
  }

  useItem(kart) {
    if (!kart.item || kart.finished) return;
    const item = kart.item;
    kart.item = null;
    if (item === 'boost') {
      kart.boost = Math.max(kart.boost, 1.6);
      if (kart.isPlayer) audio.boost();
    } else if (item === 'shield') {
      kart.shield = 7;
      if (kart.isPlayer) audio.shield();
    } else if (item === 'surge') {
      kart.surge = 3.4;
      kart.boost = Math.max(kart.boost, 3.4);
      if (kart.isPlayer) audio.boost();
    } else if (item === 'slick') {
      this.slicks.push({
        x: kart.x - Math.cos(kart.angle) * 44,
        y: kart.y - Math.sin(kart.angle) * 44,
        angle: kart.angle, owner: kart.number, age: 0,
      });
      if (kart.isPlayer) audio.pickup();
    }
  }

  stepKart(kart, input, dt) {
    const near = nearestSample(this.track, kart.x, kart.y, kart.index);
    const prevIndex = kart.index;
    kart.index = near.index;
    const offTrack = near.dist > TRACK_WIDTH / 2 - 6;

    // Lap counting: crossing sample 0 forward.
    if (prevIndex > 640 && kart.index < 80 && kart.speed > 0) {
      if (!kart.crossedStart) {
        kart.crossedStart = true;
      } else if (!kart.finished) {
        kart.lap += 1;
        if (kart.lap > this.totalLaps) {
          kart.finished = true;
          kart.finishTime = this.raceTime;
          if (kart.isPlayer) this.finishRace();
        } else if (kart.isPlayer) {
          this.showBanner(kart.lap === this.totalLaps
            ? 'FINAL LAP!' : `LAP ${kart.lap}/${this.totalLaps}`);
          audio.lap();
        }
      }
    }
    kart.progress = raceProgress(this.track, kart.lap - 1, kart.index) +
      (kart.crossedStart ? 0 : -this.track.length);

    // Wrong-way warning for the player: heading against the centre line
    // at speed for more than a moment almost always means a spin recovery
    // went the wrong way round the hairpin.
    if (kart.isPlayer && this.phase === 'race') {
      const facing = Math.cos(angleDelta(kart.angle, sampleAt(this.track, kart.index).angle));
      if (facing < -0.45 && kart.speed > 90) {
        kart.wrongWay = (kart.wrongWay || 0) + dt;
        if (kart.wrongWay > 0.8) this.showBanner('WRONG WAY!', 0.9);
      } else {
        kart.wrongWay = 0;
      }
    }

    if (kart.spin > 0) {
      kart.spin -= dt;
      kart.spinAngle += dt * 11;
      kart.speed = Math.max(0, kart.speed - 340 * dt);
    } else {
      const boosting = kart.boost > 0 || kart.surge > 0;
      let top = MAX_SPEED * (kart.isPlayer ? 1 : kart.skill);
      if (boosting) top *= 1.42;
      if (offTrack && !boosting) top *= 0.52;
      if (input.throttle > 0) {
        kart.speed += (boosting ? 430 : 300) * dt * input.throttle;
      } else if (input.throttle < 0) {
        kart.speed += (kart.speed > 8 ? -520 : -190) * dt;
      } else {
        kart.speed -= kart.speed * 0.55 * dt;
      }
      kart.speed = Math.max(-130, Math.min(top, kart.speed));
      if (!boosting && kart.speed > top) kart.speed -= 260 * dt;

      const steerAuthority = Math.min(1, Math.abs(kart.speed) / 150);
      let turn = input.steer * 2.35 * steerAuthority;
      if (input.drift && Math.abs(kart.speed) > 210 && input.steer !== 0) {
        turn *= 1.65;
        kart.driftCharge = Math.min(1.4, kart.driftCharge + dt);
        kart.speed -= 46 * dt;
        this.spawnDriftSparks(kart);
      } else if (kart.driftCharge > 0) {
        if (kart.driftCharge > 0.55) {
          kart.boost = Math.max(kart.boost, 0.55 + kart.driftCharge * 0.4);
          if (kart.isPlayer) audio.boost();
        }
        kart.driftCharge = 0;
      }
      kart.angle += turn * dt * (kart.speed < 0 ? -1 : 1);
    }

    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;

    kart.boost = Math.max(0, kart.boost - dt);
    kart.shield = Math.max(0, kart.shield - dt);
    kart.surge = Math.max(0, kart.surge - dt);

    // Item boxes.
    if (!kart.item && !kart.finished) {
      for (const box of this.itemBoxes) {
        if (box.taken > 0) continue;
        if ((box.x - kart.x) ** 2 + (box.y - kart.y) ** 2 < 42 ** 2) {
          box.taken = 6;
          kart.item = rollItem(this.rng, kart.position, this.karts.length);
          kart.aiItemDelay = 0.8 + this.rng() * 2.4;
          if (kart.isPlayer) {
            audio.pickup();
            this.showBanner('ITEM GET!', 1.1);
          }
          break;
        }
      }
    }

    // Ice slicks.
    for (const slick of this.slicks) {
      if (slick.age < 0.6 && slick.owner === kart.number) continue;
      if ((slick.x - kart.x) ** 2 + (slick.y - kart.y) ** 2 < 36 ** 2) {
        if (kart.shield > 0 || kart.surge > 0) {
          slick.age = 99;
          if (kart.isPlayer) audio.shield();
        } else if (kart.spin <= 0) {
          kart.spin = 1.15;
          kart.spinAngle = 0;
          slick.age = 99;
          if (kart.isPlayer) {
            audio.slip();
            this.showBanner('SLIPPED!', 1.2);
          }
        }
      }
    }
  }

  spawnDriftSparks(kart) {
    if (this.particles.length > 260) return;
    this.particles.push({
      x: kart.x - Math.cos(kart.angle) * 22,
      y: kart.y - Math.sin(kart.angle) * 22,
      vx: (this.rng() - 0.5) * 90,
      vy: (this.rng() - 0.5) * 90,
      size: 2.6 + this.rng() * 2.6,
      color: kart.driftCharge > 0.55 ? '#ffd23d' : '#9fe8ff',
      life: 0.45, maxLife: 0.45,
    });
  }

  aiInput(kart, dt) {
    kart.laneTimer -= dt;
    if (kart.laneTimer <= 0) {
      kart.laneTimer = 2.5 + this.rng() * 4;
      kart.lane = (this.rng() - 0.5) * 116;
    }
    const lookAhead = 26 + Math.abs(kart.speed) * 0.055;
    const target = sampleAt(this.track, kart.index + Math.round(lookAhead));
    const tx = target.x - Math.sin(target.angle) * kart.lane;
    const ty = target.y + Math.cos(target.angle) * kart.lane;
    const desired = Math.atan2(ty - kart.y, tx - kart.x);
    const delta = angleDelta(desired, kart.angle);
    const steer = Math.max(-1, Math.min(1, delta * 2.4));

    // Slow for curvature ahead, rubber-band a touch toward the player.
    let curve = 0;
    for (let i = 8; i < 60; i += 8) {
      curve = Math.max(curve, sampleAt(this.track, kart.index + i).curve);
    }
    const player = this.karts[0];
    const gap = kart.progress - player.progress;
    const band = Math.max(-0.055, Math.min(0.075, -gap / 26000));
    const targetSpeed = MAX_SPEED * kart.skill * (1 + band) *
      Math.max(0.52, 1 - curve * 1.55);
    const throttle = kart.speed < targetSpeed ? 1 : (kart.speed > targetSpeed + 46 ? -0.55 : 0.25);

    if (kart.item && !kart.finished) {
      kart.aiItemDelay -= dt;
      if (kart.aiItemDelay <= 0) this.useItem(kart);
    }
    return { steer, throttle, drift: Math.abs(delta) > 0.62 && kart.speed > 250 };
  }

  collideKarts() {
    for (let i = 0; i < this.karts.length; i++) {
      for (let j = i + 1; j < this.karts.length; j++) {
        const a = this.karts[i];
        const b = this.karts[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 46 * 46 || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (46 - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const surgeKart = a.surge > 0 ? a : (b.surge > 0 ? b : null);
        const victim = surgeKart === a ? b : a;
        if (surgeKart && victim.shield <= 0 && victim.spin <= 0) {
          victim.spin = 1.0;
          victim.spinAngle = 0;
          if (victim.isPlayer) audio.slip();
        } else {
          const avg = (a.speed + b.speed) / 2;
          a.speed = avg * 0.94;
          b.speed = avg * 0.94;
          if (a.isPlayer || b.isPlayer) audio.bump();
        }
      }
    }
  }

  finishRace() {
    this.phase = 'finished';
    this.updatePositions();
    const player = this.karts[0];
    if (player.position === 1) {
      audio.fanfare();
      for (let i = 0; i < 70; i++) this.spawnConfetti(player);
    }
  }

  update(dt, input) {
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const beep = Math.ceil(this.countdown);
      if (beep !== this.lastBeep && beep >= 0) {
        this.lastBeep = beep;
        audio.countBeep(beep === 0);
      }
      if (this.countdown <= -0.55) {
        this.phase = 'race';
        this.showBanner('GO!', 1.0);
      }
    }
    const racing = this.phase === 'race' || this.phase === 'finished';
    if (racing && !shotMode) {
      if (this.phase === 'race') this.raceTime += dt;
      this.stepKart(this.karts[0], this.phase === 'race' ? input : this.aiInput(this.karts[0], dt), dt);
      for (let i = 1; i < this.karts.length; i++) {
        this.stepKart(this.karts[i], this.aiInput(this.karts[i], dt), dt);
      }
      this.collideKarts();
      this.updatePositions();
      for (const box of this.itemBoxes) box.taken = Math.max(0, box.taken - dt);
      for (const slick of this.slicks) slick.age += dt;
      this.slicks = this.slicks.filter((s) => s.age < 26);
    }
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    const player = this.karts[0];
    if (!shotMode) {
      const lookX = player.x + Math.cos(player.angle) * 90;
      const lookY = player.y + Math.sin(player.angle) * 90;
      this.camera.x += (lookX - this.camera.x) * Math.min(1, dt * 4.2);
      this.camera.y += (lookY - this.camera.y) * Math.min(1, dt * 4.2);
    }
    audio.setEngine(player.speed / MAX_SPEED, racing);
  }

  draw(time) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawWorld(ctx, this, time);
    if (this.phase === 'title') {
      drawHud(ctx, this, time);
      drawTitle(ctx, this, time);
    } else if (this.phase === 'countdown') {
      drawHud(ctx, this, time);
      drawCountdown(ctx, this);
    } else if (this.phase === 'finished') {
      drawHud(ctx, this, time);
      drawResults(ctx, this, time);
    } else {
      drawHud(ctx, this, time);
    }
  }
}

const game = new Game();
window.__auroraKart = { game };

const keys = new Set();
let mouseDown = false;
let mousePos = { x: VIEW_W / 2, y: VIEW_H / 2 };

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    event.preventDefault();
  }
  keys.add(key);
  audio.ensure();
  if (key === ' ' && game.phase === 'race') game.useItem(game.karts[0]);
  if (key === 'enter' && (game.phase === 'title' || game.phase === 'finished')) game.startRace();
  if (key === 'r' && game.phase !== 'title') game.startRace();
  if (key === 'm') audio.toggleMute();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', (event) => {
  audio.ensure();
  mousePos = canvasPos(event);
  mouseDown = true;
  if (game.phase === 'title' || game.phase === 'finished') {
    game.startRace();
  } else if (game.phase === 'race') {
    game.useItem(game.karts[0]);
  }
});
window.addEventListener('pointermove', (event) => { mousePos = canvasPos(event); });
window.addEventListener('pointerup', () => { mouseDown = false; });

function readInput() {
  let steer = 0;
  let throttle = 0;
  if (keys.has('a') || keys.has('arrowleft')) steer -= 1;
  if (keys.has('d') || keys.has('arrowright')) steer += 1;
  if (keys.has('w') || keys.has('arrowup')) throttle += 1;
  if (keys.has('s') || keys.has('arrowdown')) throttle -= 1;
  if (mouseDown && game.phase === 'race') {
    const player = game.karts[0];
    const worldX = game.camera.x + (mousePos.x - VIEW_W / 2);
    const worldY = game.camera.y + (mousePos.y - VIEW_H / 2);
    const desired = Math.atan2(worldY - player.y, worldX - player.x);
    steer = Math.max(-1, Math.min(1, angleDelta(desired, player.angle) * 2.2));
    throttle = 1;
  }
  return { steer, throttle, drift: keys.has('shift') };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  game.update(dt, readInput());
  game.draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export { ordinal };
