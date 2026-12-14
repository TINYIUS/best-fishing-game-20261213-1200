// The lake itself: sky by the hour, far shore, water above and below,
// the dock, and the angler. Dynamic fishing entities live in fishing.js.

import { VIEW } from './config.js';

const W = VIEW.w, H = VIEW.h, SURF = VIEW.surfaceY;

// Palette keyframes across the day; colours lerp between neighbours.
const SKY_KEYS = [
  { h: 6.0, top: '#6a74c4', mid: '#f08a5e', low: '#ffd98a', water: '#3d8aa0', deep: '#1a4a5c', hill: '#55649a', shore: '#41655a', sun: '#ffb36b' },
  { h: 8.5, top: '#6db3e8', mid: '#a8d4f0', low: '#e8f4e2', water: '#3f8fae', deep: '#1a4a63', hill: '#6b93a8', shore: '#4d7a5c', sun: '#fff3c4' },
  { h: 12.5, top: '#4fa8e8', mid: '#9fd8f4', low: '#e6f7ee', water: '#35a3c4', deep: '#14506e', hill: '#5d93ad', shore: '#47855f', sun: '#fffbe8' },
  { h: 15.5, top: '#5aa4dc', mid: '#a5cfe8', low: '#f2e8c8', water: '#3a94b4', deep: '#184c66', hill: '#628aa3', shore: '#4a7d5a', sun: '#ffedb8' },
  { h: 18.0, top: '#4c4cae', mid: '#e86a5a', low: '#ffd08a', water: '#2f7d9e', deep: '#143c54', hill: '#454e8a', shore: '#35604e', sun: '#ff9a52' },
  { h: 19.8, top: '#1c2a5e', mid: '#3f529a', low: '#8a6a9e', water: '#2a5a7d', deep: '#0e2c44', hill: '#2c3a66', shore: '#24473c', sun: '#f4ead0' },
  { h: 22.0, top: '#101c46', mid: '#2a3c6e', low: '#54548a', water: '#224c6e', deep: '#0a2036', hill: '#1f2c52', shore: '#1d3a32', sun: '#f4ead0' },
];

function hexRgb(colour) {
  if (colour.startsWith('rgb')) {
    return colour.match(/\d+/g).slice(0, 3).map(Number);
  }
  return [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(hour) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour > SKY_KEYS[i + 1].h) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a.h) / (b.h - a.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'hill', 'shore', 'sun']) out[k] = mix(a[k], b[k], t);
  out.night = Math.max(0, Math.min(1, (hour - 18.6) / 1.4));
  out.duskGlow = Math.max(0, 1 - Math.abs(hour - 18.1) / 1.5);
  return out;
}

// Deterministic scenery scatter (same shore every visit).
function scatter(seed, n) {
  const out = [];
  let a = seed;
  for (let i = 0; i < n; i++) {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    out.push(a / 0x7fffffff);
  }
  return out;
}
const STARS = scatter(991, 140);
const CLOUDS = scatter(517, 24);
const TREES = scatter(733, 60);
const PLANTS = scatter(311, 80);
const ROCKS = scatter(197, 40);
const FIREFLIES = scatter(887, 36);

export function drawBackdrop(ctx, state, t) {
  const pal = paletteAt(state.hour);
  const sky = ctx.createLinearGradient(0, 0, 0, SURF);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.62, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURF + 2);

  // Stars fade in with night.
  if (pal.night > 0.03) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      const x = STARS[i * 2] * W, y = STARS[i * 2 + 1] * (SURF - 90);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
      ctx.globalAlpha = pal.night * tw * 0.9;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  drawSunMoon(ctx, state, pal);
  drawClouds(ctx, state, pal, t);
  drawBirds(ctx, state, pal, t);

  // Snow-capped peaks behind everything, pale with distance.
  ctx.fillStyle = mix(pal.hill, '#e8f0f4', 0.45 - pal.night * 0.3);
  ctx.globalAlpha = 0.5;
  const peaks = [[90, 168], [300, 205], [520, 150], [760, 196], [990, 158], [1200, 188]];
  ctx.beginPath();
  ctx.moveTo(-40, SURF);
  for (const [px, ph] of peaks) {
    ctx.lineTo(px - 130, SURF);
    ctx.lineTo(px, SURF - ph);
    ctx.lineTo(px + 130, SURF);
  }
  ctx.lineTo(W + 40, SURF);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = mix('#ffffff', '#aebdd4', pal.night * 0.7 + pal.duskGlow * 0.3);
  for (const [px, ph] of peaks) {
    ctx.beginPath();
    ctx.moveTo(px - 26, SURF - ph + 34);
    ctx.lineTo(px, SURF - ph);
    ctx.lineTo(px + 26, SURF - ph + 34);
    ctx.lineTo(px + 10, SURF - ph + 26);
    ctx.lineTo(px, SURF - ph + 36);
    ctx.lineTo(px - 12, SURF - ph + 25);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Far hills, two layers.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, SURF);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, SURF - 74 - Math.sin(x * 0.004 + 1.3) * 34 - Math.sin(x * 0.011) * 12);
  }
  ctx.lineTo(W, SURF); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, SURF);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, SURF - 38 - Math.sin(x * 0.006 + 4.1) * 22 - Math.sin(x * 0.017 + 2) * 7);
  }
  ctx.lineTo(W, SURF); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;

  // Tree line on the far shore.
  ctx.fillStyle = pal.shore;
  ctx.fillRect(0, SURF - 16, W, 18);
  for (let i = 0; i < 30; i++) {
    const x = TREES[i * 2] * W;
    const hgt = 22 + TREES[i * 2 + 1] * 30;
    const wdt = 13 + TREES[i * 2 + 1] * 10;
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, SURF - 12);
    ctx.lineTo(x, SURF - 12 - hgt);
    ctx.lineTo(x + wdt / 2, SURF - 12);
    ctx.closePath(); ctx.fill();
  }
  // A tiny cabin with a lit window at dusk.
  const cx = 1052, cy = SURF - 14;
  ctx.fillStyle = mix('#5a4632', '#241c2e', pal.night * 0.7);
  ctx.fillRect(cx, cy - 26, 44, 26);
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 26); ctx.lineTo(cx + 22, cy - 44); ctx.lineTo(cx + 49, cy - 26);
  ctx.closePath(); ctx.fill();
  const lit = 0.25 + pal.duskGlow * 0.75 + pal.night * 0.6;
  ctx.fillStyle = `rgba(255,205,110,${Math.min(1, lit)})`;
  ctx.fillRect(cx + 9, cy - 18, 9, 10);
  ctx.fillRect(cx + 27, cy - 18, 9, 10);

  // Mist bands drifting over the far shore, thickest at dawn.
  const mist = 0.10 + (state.hour < 8.5 ? 0.16 : 0) + pal.night * 0.08;
  for (let i = 0; i < 3; i++) {
    const my = SURF - 26 - i * 26;
    const off = Math.sin(t * 0.07 + i * 2.2) * 60;
    const grad = ctx.createLinearGradient(0, my - 14, 0, my + 14);
    grad.addColorStop(0, 'rgba(240,248,252,0)');
    grad.addColorStop(0.5, `rgba(240,248,252,${mist})`);
    grad.addColorStop(1, 'rgba(240,248,252,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(off - 80, my - 14, W + 160, 28);
  }
  return pal;
}

function drawBirds(ctx, state, pal, t) {
  if (pal.night > 0.4 || state.weather.id === 'rain') return;
  ctx.strokeStyle = `rgba(30,44,58,${0.55 * (1 - pal.night)})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const speed = 16 + i * 3;
    const x = ((i * 263 + t * speed) % (W + 240)) - 120;
    const y = 66 + (i % 3) * 30 + Math.sin(t * 0.9 + i * 1.8) * 7;
    const flap = Math.sin(t * 7 + i * 2.4) * 5;
    const s = 9 + (i % 3) * 2.5;
    ctx.beginPath();
    ctx.moveTo(x - s, y - flap);
    ctx.quadraticCurveTo(x - s * 0.4, y + 2, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y + 2, x + s, y - flap);
    ctx.stroke();
  }
}

function drawSunMoon(ctx, state, pal) {
  const dayT = Math.max(0, Math.min(1, (state.hour - 6) / 13.5));
  const sunX = 120 + dayT * (W - 240);
  const sunY = SURF - 26 - Math.sin(dayT * Math.PI) * 205;
  if (state.hour < 19.6) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
    glow.addColorStop(0, 'rgba(255,225,160,0.85)');
    glow.addColorStop(0.25, 'rgba(255,200,120,0.35)');
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sunX, sunY, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  }
  if (pal.night > 0.05) {
    const mx = 1090, my = 84;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    glow.addColorStop(0, `rgba(220,232,255,${0.5 * pal.night})`);
    glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = pal.night;
    ctx.fillStyle = '#f2ecd8';
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath(); ctx.arc(mx - 11, my - 6, 20, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawClouds(ctx, state, pal, t) {
  const drift = state.weather.id === 'breeze' ? 14 : 5;
  ctx.fillStyle = mix('#ffffff', '#8d94b8', pal.night * 0.75 + pal.duskGlow * 0.25);
  for (let i = 0; i < 8; i++) {
    const baseX = CLOUDS[i * 3] * (W + 320) - 160;
    const x = ((baseX + t * drift * (0.5 + CLOUDS[i * 3 + 2])) % (W + 320)) - 160;
    const y = 34 + CLOUDS[i * 3 + 1] * 120;
    const s = 0.7 + CLOUDS[i * 3 + 2] * 0.9;
    ctx.globalAlpha = 0.5 + CLOUDS[i * 3 + 1] * 0.3;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawWater(ctx, state, pal, t) {
  // Underwater body.
  const grad = ctx.createLinearGradient(0, SURF, 0, H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(0.45, mix(pal.water, pal.deep, 0.55));
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURF, W, H - SURF);

  // Light rays slanting down (daytime).
  const rayAlpha = 0.085 * (1 - pal.night) * (1 - pal.duskGlow * 0.75);
  if (rayAlpha > 0.01) {
    ctx.fillStyle = `rgba(255,250,215,${rayAlpha})`;
    for (let i = 0; i < 6; i++) {
      const x = 300 + i * 165 + Math.sin(t * 0.24 + i * 2.1) * 26;
      ctx.beginPath();
      ctx.moveTo(x, SURF);
      ctx.lineTo(x + 54, SURF);
      ctx.lineTo(x + 150, H);
      ctx.lineTo(x + 40, H);
      ctx.closePath(); ctx.fill();
    }
  }

  drawLakeBed(ctx, state, pal, t);

  // Caustic light nets crawling over the bed and the lower water.
  const caustic = 0.10 * (1 - pal.night * 0.8);
  if (caustic > 0.015) {
    ctx.strokeStyle = `rgba(200,240,255,${caustic})`;
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = SURF + 120 + row * 62;
      ctx.beginPath();
      for (let x = 220; x <= W; x += 36) {
        const yy = y + Math.sin(x * 0.02 + t * 1.7 + row * 1.9) * 7;
        if (x === 220) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  // Slow bubbles rising from the weeds and the wreck.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 26; i++) {
    const bx = 300 + PLANTS[i % PLANTS.length] * (W - 380);
    const cycle = (t * (0.05 + (i % 5) * 0.012) + i * 0.37) % 1;
    const by = H - 60 - cycle * (H - SURF - 110);
    const r = 1.6 + (i % 4) * 0.9 + cycle * 1.6;
    ctx.globalAlpha = 0.5 * Math.sin(cycle * Math.PI);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(t * 1.4 + i * 2.6) * 6, by, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // A feeding frenzy sets the whole surface glittering gold.
  if (state.frenzyLeft > 0) {
    for (let i = 0; i < 46; i++) {
      const x = (i * 149 + Math.floor(t * 3) * 83) % W;
      const y = SURF + 4 + (i % 6) * 9;
      const tw = Math.abs(Math.sin(t * 5 + i * 2.7));
      ctx.fillStyle = `rgba(255,214,110,${0.25 + tw * 0.6})`;
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + tw * 9, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lucky Lantern water: a golden pool where the rare ones gather today.
  if (state.luckySpot && state.spot.id === state.luckySpot.id) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.4);
    const pool = ctx.createRadialGradient(820, SURF + 66, 30, 820, SURF + 66, 430);
    pool.addColorStop(0, `rgba(255,205,100,${0.34 * pulse})`);
    pool.addColorStop(0.55, `rgba(255,180,80,${0.16 * pulse})`);
    pool.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(820, SURF + 66, 430, 128, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little paper lanterns drifting on the lucky water.
    for (let i = 0; i < 5; i++) {
      const lx = 560 + i * 150 + Math.sin(t * 0.7 + i * 2.2) * 16;
      const ly = SURF + 12 + (i % 3) * 15 + Math.sin(t * 1.6 + i * 1.7) * 2.4;
      const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 44);
      halo.addColorStop(0, 'rgba(255,220,140,0.85)');
      halo.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx, ly, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffdf9e';
      ctx.beginPath(); ctx.ellipse(lx, ly, 11, 8.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(180,110,40,0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(lx, ly, 11, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx - 11, ly); ctx.lineTo(lx + 11, ly); ctx.stroke();
      // Reflection streak under each lantern.
      ctx.fillStyle = 'rgba(255,210,120,0.35)';
      for (let r = 0; r < 4; r++) {
        const rw = 16 - r * 2.6;
        ctx.beginPath();
        ctx.ellipse(lx + Math.sin(t * 2.6 + i + r) * 3, ly + 13 + r * 9, rw, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Surface skin: bright line + moving glints.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, SURF - 1.5, W, 2.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + t * (state.weather.id === 'breeze' ? 46 : 20)) % (W + 80)) - 40;
    const y = SURF + 4 + (i % 5) * 5;
    const len = 16 + (i % 4) * 9;
    ctx.globalAlpha = 0.16 + 0.2 * Math.abs(Math.sin(t * 1.4 + i * 2.3));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.4, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Sun / moon glitter path.
  const dayT = Math.max(0, Math.min(1, (state.hour - 6) / 13.5));
  const gx = state.hour < 19.6 ? 120 + dayT * (W - 240) : 1090;
  const gAlpha = state.hour < 19.6 ? 0.16 + pal.duskGlow * 0.3 : 0.22 * pal.night;
  if (gAlpha > 0.02) {
    for (let i = 0; i < 34; i++) {
      const y = SURF + 6 + i * 7.5;
      const spread = 14 + i * 3.4;
      const x = gx + Math.sin(t * 2.2 + i * 3.7) * spread * 0.55;
      const len = 12 + (i % 5) * 7 + i * 0.7;
      ctx.strokeStyle = state.hour < 19.6 ? 'rgba(255,214,150,1)' : 'rgba(210,228,255,1)';
      ctx.globalAlpha = gAlpha * (1 - i / 40) * (0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i)));
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  if (state.weather.id === 'rain') drawRain(ctx, t);
}

function drawLakeBed(ctx, state, pal, t) {
  // Sandy bed with a drop-off that deepens by spot.
  const bedY = H - 26 - state.spot.depth * 30;
  ctx.fillStyle = mix('#8a7a56', '#1c2c38', 0.35 + pal.night * 0.45);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, bedY + 34);
  for (let x = 0; x <= W; x += 60) {
    ctx.lineTo(x, bedY + Math.sin(x * 0.008 + 2) * 12 + (x / W) * 26);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  // Rocks.
  for (let i = 0; i < 14; i++) {
    const x = 240 + ROCKS[i * 2] * (W - 300);
    const y = bedY + 16 + ROCKS[i * 2 + 1] * 44;
    const r = 12 + ROCKS[i * 2 + 1] * 26;
    ctx.fillStyle = mix('#5d6a72', '#16242e', pal.night * 0.6);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.35, r * 0.72, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.55, r * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weed beds swaying; denser in the shallows.
  const weedCount = state.spot.id === 'shallows' ? 34 : state.spot.id === 'pier' ? 20 : 14;
  ctx.strokeStyle = mix('#3f7d4e', '#12291f', pal.night * 0.55);
  ctx.lineCap = 'round';
  for (let i = 0; i < weedCount; i++) {
    const x = 230 + PLANTS[i * 2] * (W - 280);
    const hgt = 46 + PLANTS[i * 2 + 1] * 110;
    const sway = Math.sin(t * 0.9 + i * 1.3) * 9;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, bedY + 40);
    ctx.quadraticCurveTo(x + sway * 0.4, bedY + 40 - hgt * 0.6, x + sway, bedY + 40 - hgt);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 7, bedY + 42);
    ctx.quadraticCurveTo(x + 7 - sway * 0.3, bedY + 42 - hgt * 0.45, x + 7 - sway * 0.7, bedY + 42 - hgt * 0.72);
    ctx.stroke();
  }

  // Sunken log in the channel.
  if (state.spot.id === 'channel') {
    ctx.save();
    ctx.translate(880, bedY + 30);
    ctx.rotate(-0.06);
    ctx.fillStyle = mix('#5c4630', '#1a140e', pal.night * 0.6);
    ctx.fillRect(-120, -13, 240, 26);
    ctx.fillStyle = mix('#7d6244', '#2a2016', pal.night * 0.6);
    ctx.beginPath(); ctx.ellipse(120, 0, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(120, 0, 7, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(200,225,245,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 97 + t * 260) % (W + 60)) - 30;
    const y = (i * 61 + t * 620) % (SURF + 30);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 15);
  }
  ctx.stroke();
  // Rain rings on the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 22; i++) {
    const x = (i * 211 + Math.floor(t * 2.4) * 67) % W;
    const r = 3 + ((t * 2.4 + i * 0.37) % 1) * 11;
    ctx.globalAlpha = 0.5 * (1 - r / 15);
    ctx.beginPath();
    ctx.ellipse(x, SURF + 3 + (i % 4) * 4, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Shore dressing per spot, drawn over the water's edge.
export function drawSpotDressing(ctx, state, pal, t) {
  if (state.spot.id === 'shallows') {
    // Reeds and lily pads.
    for (let i = 0; i < 26; i++) {
      const x = 300 + PLANTS[(i * 3) % PLANTS.length] * (W - 360);
      if (x < 330 && i % 2) continue;
      const hgt = 44 + PLANTS[(i * 3 + 1) % PLANTS.length] * 52;
      const sway = Math.sin(t * 1.1 + i * 1.9) * 4;
      ctx.strokeStyle = mix('#4d7d45', '#1d3324', pal.night * 0.6);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, SURF + 6);
      ctx.quadraticCurveTo(x + sway * 0.5, SURF - hgt * 0.6, x + sway, SURF - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = mix('#7a5230', '#33241a', pal.night * 0.6);
        ctx.beginPath();
        ctx.ellipse(x + sway, SURF - hgt - 7, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = 380 + PLANTS[(i * 5 + 2) % PLANTS.length] * (W - 460);
      const y = SURF + 8 + (i % 3) * 9 + Math.sin(t * 1.3 + i * 2.2) * 1.6;
      ctx.fillStyle = mix('#4d8a52', '#1e3a28', pal.night * 0.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 26, 7.5, 0, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(x, y);
      ctx.closePath(); ctx.fill();
      if (i % 4 === 1) {
        ctx.fillStyle = mix('#f2a7c3', '#8a5a72', pal.night * 0.5);
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 5, y - 4 + Math.sin(a) * 2.4, 5.5, 3.4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath(); ctx.arc(x, y - 4, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (state.spot.id === 'channel') {
    // Rocky point on the right.
    ctx.fillStyle = mix('#66727c', '#232f3a', pal.night * 0.65);
    ctx.beginPath();
    ctx.moveTo(W, SURF + 4);
    ctx.lineTo(W - 150, SURF + 4);
    ctx.lineTo(W - 104, SURF - 38);
    ctx.lineTo(W - 52, SURF - 64);
    ctx.lineTo(W, SURF - 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.moveTo(W - 104, SURF - 38); ctx.lineTo(W - 52, SURF - 64); ctx.lineTo(W - 30, SURF - 30);
    ctx.lineTo(W - 78, SURF - 16);
    ctx.closePath(); ctx.fill();
    // A pine leaning over the channel.
    ctx.strokeStyle = mix('#4a3826', '#201812', pal.night * 0.6);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(W - 46, SURF - 58);
    ctx.quadraticCurveTo(W - 66, SURF - 108, W - 98, SURF - 132);
    ctx.stroke();
    ctx.fillStyle = mix('#3c6b4a', '#18301f', pal.night * 0.6);
    for (const [dx, dy, r] of [[-98, -140, 34], [-128, -122, 26], [-70, -124, 25], [-100, -162, 24]]) {
      ctx.beginPath();
      ctx.ellipse(W + dx, SURF + dy, r * 1.25, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.spot.id === 'pier') {
    // Lantern Pier: posts marching into the water, lanterns lit at dusk.
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 185;
      const top = SURF - 64 - (i % 2) * 10;
      ctx.fillStyle = mix('#5c4630', '#241a12', pal.night * 0.6);
      ctx.fillRect(x - 4, top, 8, SURF - top + 26);
      ctx.fillRect(x - 16, top - 4, 32, 6);
      drawLantern(ctx, x, top + 14, pal, t, i);
      // Reflection shimmer.
      const lit = 0.25 + pal.duskGlow * 0.75 + pal.night;
      if (lit > 0.3) {
        for (let r = 0; r < 9; r++) {
          const y = SURF + 8 + r * 11;
          const len = 10 + r * 3.4;
          ctx.strokeStyle = 'rgba(255,196,96,1)';
          ctx.globalAlpha = Math.min(0.5, lit * 0.4) * (1 - r / 11) * (0.5 + 0.5 * Math.abs(Math.sin(t * 2.6 + r * 1.8 + i * 3)));
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(x - len / 2 + Math.sin(t * 1.8 + r) * 3, y);
          ctx.lineTo(x + len / 2 + Math.sin(t * 1.8 + r) * 3, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  if (state.spot.id === 'wreck') drawWreck(ctx, state, pal, t);
  drawForeground(ctx, state, pal, t);

  // Fireflies at dusk and night.
  const ff = Math.max(pal.duskGlow, pal.night);
  if (ff > 0.05) {
    for (let i = 0; i < 18; i++) {
      const x = 240 + FIREFLIES[i * 2] * (W - 320) + Math.sin(t * 0.6 + i * 2.4) * 22;
      const y = SURF - 30 - FIREFLIES[i * 2 + 1] * 110 + Math.cos(t * 0.8 + i * 1.7) * 14;
      const blink = Math.max(0, Math.sin(t * 1.6 + i * 2.9));
      ctx.fillStyle = `rgba(255,232,150,${ff * blink * 0.9})`;
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,232,150,${ff * blink * 0.18})`;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// The Sunken Wreck: a broken hull the heavy fish call home.
function drawWreck(ctx, state, pal, t) {
  const bedY = H - 26 - state.spot.depth * 30;
  ctx.save();
  ctx.translate(900, bedY - 40);
  ctx.rotate(0.045);
  const hull = mix('#5c4630', '#14100c', 0.25 + pal.night * 0.55);
  const hullDark = mix('#3e2f20', '#0c0906', 0.25 + pal.night * 0.55);
  // Hull shell, bow up to the right.
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-240, 34);
  ctx.quadraticCurveTo(-250, -34, -196, -52);
  ctx.lineTo(150, -38);
  ctx.quadraticCurveTo(238, -30, 262, -84);
  ctx.quadraticCurveTo(268, -30, 226, 22);
  ctx.quadraticCurveTo(120, 52, -60, 50);
  ctx.quadraticCurveTo(-190, 48, -240, 34);
  ctx.closePath(); ctx.fill();
  // Plank seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-232, 18 - i * 17);
    ctx.quadraticCurveTo(0, 34 - i * 17, 232, -6 - i * 15);
    ctx.stroke();
  }
  // Exposed ribs where the planking rotted away.
  ctx.strokeStyle = hullDark;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const rx = -150 + i * 62;
    ctx.beginPath();
    ctx.moveTo(rx, 40);
    ctx.quadraticCurveTo(rx + 8, -26, rx + 30, -62 - (i % 2) * 14);
    ctx.stroke();
  }
  // A dark hold mouth, and something glinting inside it.
  ctx.fillStyle = 'rgba(4,12,18,0.88)';
  ctx.beginPath();
  ctx.ellipse(66, 2, 74, 30, -0.05, 0, Math.PI * 2);
  ctx.fill();
  const glint = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.8));
  ctx.fillStyle = `rgba(255,214,110,${0.75 * glint})`;
  for (const [gx, gy, gr] of [[30, 14, 5], [58, 20, 6.5], [88, 13, 5], [72, 24, 4.4], [44, 24, 4]]) {
    ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
  }
  // Broken mast leaning over the hold, tattered sail remnant.
  ctx.strokeStyle = hullDark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-40, -44);
  ctx.quadraticCurveTo(-66, -150, -118, -206);
  ctx.stroke();
  ctx.fillStyle = mix('rgba(232,222,196,0.75)', 'rgba(70,76,96,0.75)', pal.night * 0.7);
  ctx.beginPath();
  ctx.moveTo(-104, -196);
  ctx.quadraticCurveTo(-52, -168 + Math.sin(t * 1.6) * 5, -58, -118);
  ctx.quadraticCurveTo(-84, -140, -88, -104);
  ctx.quadraticCurveTo(-96, -150, -104, -196);
  ctx.closePath(); ctx.fill();
  // Anchor half-buried beside the bow.
  ctx.strokeStyle = mix('#5d6a72', '#1a242c', pal.night * 0.6);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(300, 44); ctx.lineTo(300, -16);
  ctx.moveTo(278, -2); ctx.lineTo(322, -2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(300, 22, 30, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();
}

// Dark foreground reeds framing the corners, so the lake has depth.
function drawForeground(ctx, state, pal, t) {
  const dark = mix('#1e3a2c', '#0a1410', 0.35 + pal.night * 0.5);
  ctx.strokeStyle = dark;
  ctx.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const left = i < 8;
    const x = left ? 8 + i * 17 : W - 8 - (i - 8) * 19;
    const hgt = 120 + PLANTS[i % PLANTS.length] * 150;
    const sway = Math.sin(t * 0.9 + i * 1.6) * 7;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(x, H + 6);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x + 9, H + 6);
    ctx.quadraticCurveTo(x + 9 - sway * 0.3, H - hgt * 0.45, x + 9 - sway * 0.7, H - hgt * 0.74);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(x + sway, H - hgt - 12, 5.5, 17, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A soft vignette pulls the eye to the water.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(4,14,20,0)');
  vig.addColorStop(1, 'rgba(4,14,20,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

export function drawLantern(ctx, x, y, pal, t, seed = 0) {
  const lit = Math.min(1, 0.2 + pal.duskGlow * 0.9 + pal.night * 1.1);
  const flicker = 0.92 + 0.08 * Math.sin(t * 11 + seed * 7) * Math.sin(t * 5.3 + seed);
  if (lit > 0.15) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 74);
    glow.addColorStop(0, `rgba(255,205,110,${0.55 * lit * flicker})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 74, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x - 9, y - 13, 18, 4);
  ctx.fillRect(x - 9, y + 9, 18, 4);
  ctx.fillStyle = `rgba(255,${Math.round(190 + 40 * lit)},110,${0.35 + 0.65 * lit})`;
  ctx.fillRect(x - 7, y - 9, 14, 18);
  ctx.strokeStyle = 'rgba(40,28,18,0.8)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 7, y - 9, 14, 18);
  ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke();
}

// The dock, the angler, and the rod. view: {rodAngle, rodBend, charge, reeling, t}
export function drawDockAndAngler(ctx, state, pal, t, view) {
  const deckY = SURF + 2;
  // Pilings.
  ctx.fillStyle = mix('#4c3826', '#1e150e', pal.night * 0.6);
  for (const x of [26, 96, 166, 232]) ctx.fillRect(x, deckY, 13, 96);
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = mix(i % 2 ? '#7d5c3a' : '#8a6844', '#2e2114', pal.night * 0.55);
    ctx.fillRect(6 + i * 29, deckY - 9, 27, 11);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(6, deckY + 2, 262, 4);

  // Creel basket and bucket on the deck.
  ctx.fillStyle = mix('#a37c46', '#40301c', pal.night * 0.55);
  ctx.beginPath();
  ctx.moveTo(38, deckY - 9); ctx.lineTo(46, deckY - 38); ctx.lineTo(84, deckY - 38); ctx.lineTo(92, deckY - 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,18,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(42 + i * 2, deckY - 16 - i * 8);
    ctx.lineTo(88 - i * 2, deckY - 16 - i * 8);
    ctx.stroke();
  }
  ctx.fillStyle = mix('#7d8a94', '#2c363e', pal.night * 0.55);
  ctx.beginPath();
  ctx.moveTo(228, deckY - 9); ctx.lineTo(232, deckY - 34); ctx.lineTo(258, deckY - 34); ctx.lineTo(262, deckY - 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,210,235,0.8)';
  ctx.beginPath(); ctx.ellipse(245, deckY - 34, 13, 3.4, 0, 0, Math.PI * 2); ctx.fill();

  // Lantern post at the dock's end.
  ctx.fillStyle = mix('#4c3826', '#1e150e', pal.night * 0.6);
  ctx.fillRect(252, deckY - 118, 8, 112);
  ctx.fillRect(252, deckY - 118, 30, 6);
  drawLantern(ctx, 274, deckY - 100, pal, t, 3);

  // String lights sagging from the post to a shorter pole by the creel.
  ctx.fillStyle = mix('#4c3826', '#1e150e', pal.night * 0.6);
  ctx.fillRect(18, deckY - 92, 7, 86);
  const lit = Math.min(1, 0.25 + pal.duskGlow * 0.85 + pal.night);
  ctx.strokeStyle = 'rgba(30,24,18,0.75)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(21, deckY - 92);
  ctx.quadraticCurveTo(138, deckY - 58, 256, deckY - 114);
  ctx.stroke();
  for (let i = 1; i < 9; i++) {
    const k = i / 9;
    const bx = (1 - k) * (1 - k) * 21 + 2 * (1 - k) * k * 138 + k * k * 256;
    const by = (1 - k) * (1 - k) * (deckY - 92) + 2 * (1 - k) * k * (deckY - 58) + k * k * (deckY - 114);
    const bulbGlow = ctx.createRadialGradient(bx, by + 7, 1, bx, by + 7, 17);
    bulbGlow.addColorStop(0, `rgba(255,214,130,${0.75 * lit})`);
    bulbGlow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = bulbGlow;
    ctx.beginPath(); ctx.arc(bx, by + 7, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 2 ? '#ffd76a' : '#ffb36b';
    ctx.globalAlpha = 0.45 + lit * 0.55;
    ctx.beginPath(); ctx.arc(bx, by + 7, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawDockCat(ctx, pal, t, deckY);
  drawAngler(ctx, state, pal, t, view);
  return rodTip(view);
}

// Miso the dock cat, supervising. She has seen every fish you missed.
function drawDockCat(ctx, pal, t, deckY) {
  const x = 206, y = deckY - 9;
  const fur = mix('#e8e2d4', '#6a6a72', pal.night * 0.5);
  const patch = mix('#d98a4b', '#6e4526', pal.night * 0.5);
  ctx.save();
  ctx.translate(x, y);
  // Tail curling round her paws, tip flicking.
  ctx.strokeStyle = patch;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.quadraticCurveTo(-30, -2, -26, -16 + Math.sin(t * 2.3) * 3);
  ctx.stroke();
  // Sitting body.
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, -17, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.ellipse(-7, -24, 8, 11, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Front legs and paws.
  ctx.fillStyle = fur;
  ctx.fillRect(3, -18, 6, 17);
  ctx.fillRect(11, -18, 6, 17);
  ctx.beginPath(); ctx.ellipse(6, -1.5, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(15, -1.5, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  // Head, ears, face turned toward the water.
  ctx.beginPath(); ctx.arc(6, -42, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.moveTo(-4, -50); ctx.lineTo(-6, -63); ctx.lineTo(4, -54); ctx.closePath(); ctx.fill();
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(10, -53); ctx.lineTo(15, -64); ctx.lineTo(19, -51); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,160,170,0.8)';
  ctx.beginPath();
  ctx.moveTo(12.5, -54); ctx.lineTo(15, -60); ctx.lineTo(17, -53); ctx.closePath(); ctx.fill();
  const blink = Math.sin(t * 0.7) > 0.97 ? 0.15 : 1;
  ctx.fillStyle = '#24303a';
  ctx.beginPath(); ctx.ellipse(12, -43, 1.9, 2.6 * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d97b8a';
  ctx.beginPath(); ctx.arc(17.5, -38.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,60,66,0.65)';
  ctx.lineWidth = 1.1;
  for (const dy of [-2.5, 0.5, 3.5]) {
    ctx.beginPath();
    ctx.moveTo(15, -38 + dy * 0.6);
    ctx.lineTo(27, -39 + dy);
    ctx.stroke();
  }
  // A little bell collar.
  ctx.strokeStyle = '#c65b3f';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(6, -35, 10.5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(12, -26.5, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function rodTip(view) {
  const handX = 168, handY = SURF - 78;
  const len = 168;
  const a = view.rodAngle;
  // Quadratic bend: control point pulled toward the fish by rodBend.
  const cx = handX + Math.cos(a) * len * 0.55;
  const cy = handY + Math.sin(a) * len * 0.55;
  const bend = view.rodBend || 0;
  const tx = handX + Math.cos(a) * len - bend * 26;
  const ty = handY + Math.sin(a) * len + bend * 44;
  return { handX, handY, cx, cy, tx, ty };
}

function drawAngler(ctx, state, pal, t, view) {
  const x = 150, feetY = SURF - 7;
  const bob = Math.sin(t * 1.6) * 1.4;
  const lean = view.lean || 0;
  ctx.save();
  ctx.translate(x, feetY + bob * 0.3);
  ctx.rotate(lean * 0.06);

  // Legs and boots.
  ctx.fillStyle = mix('#4a5568', '#1c222e', pal.night * 0.5);
  ctx.fillRect(-13, -52, 11, 44);
  ctx.fillRect(3, -52, 11, 44);
  ctx.fillStyle = mix('#3a2e22', '#171009', pal.night * 0.5);
  ctx.fillRect(-16, -10, 17, 10);
  ctx.fillRect(1, -10, 17, 10);
  // Coat.
  const coat = mix('#c65b3f', '#5e2c20', pal.night * 0.45);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -52);
  ctx.quadraticCurveTo(-20, -96, -11, -108);
  ctx.lineTo(13, -108);
  ctx.quadraticCurveTo(20, -92, 17, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix('#e8b34b', '#7d5c22', pal.night * 0.45);
  ctx.fillRect(-17, -62, 34, 6); // belt
  // Scarf.
  ctx.fillStyle = mix('#e8b34b', '#8a6424', pal.night * 0.45);
  ctx.beginPath();
  ctx.ellipse(1, -106, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(8, -104, 7, 22 + Math.sin(t * 2.2) * 2);
  // Head.
  ctx.fillStyle = mix('#f2c49b', '#a87c5c', pal.night * 0.4);
  ctx.beginPath(); ctx.arc(2, -122, 14.5, 0, Math.PI * 2); ctx.fill();
  // Hair bun + fringe.
  ctx.fillStyle = mix('#5a3a26', '#2a1a10', pal.night * 0.5);
  ctx.beginPath(); ctx.arc(-10, -132, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.arc(2, -126, 14.5, Math.PI * 0.95, Math.PI * 1.95);
  ctx.quadraticCurveTo(2, -116, -12.5, -122);
  ctx.closePath(); ctx.fill();
  // Eye and cheek.
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(11, -121, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(240,140,120,0.55)';
  ctx.beginPath(); ctx.arc(9, -115, 3.6, 0, Math.PI * 2); ctx.fill();
  // Wide-brim hat.
  ctx.fillStyle = mix('#e3c878', '#7d683a', pal.night * 0.5);
  ctx.beginPath(); ctx.ellipse(2, -133, 27, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1, -138, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mix('#c65b3f', '#5e2c20', pal.night * 0.45);
  ctx.fillRect(-14, -140, 30, 5);

  // Arms reaching to the rod grip.
  const tip = rodTip(view);
  const handX = tip.handX - x, handY = tip.handY - feetY;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -98);
  ctx.quadraticCurveTo(24, -88, handX, handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -92);
  ctx.quadraticCurveTo(18, -78, handX - 13, handY + 9);
  ctx.stroke();
  ctx.fillStyle = mix('#f2c49b', '#a87c5c', pal.night * 0.4);
  ctx.beginPath(); ctx.arc(handX, handY, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 13, handY + 9, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself, bending under load.
  const tip2 = rodTip(view);
  ctx.strokeStyle = mix('#6b4a2c', '#2c1e10', pal.night * 0.5);
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip2.handX - 26, tip2.handY + 16);
  ctx.quadraticCurveTo(tip2.cx, tip2.cy, tip2.tx, tip2.ty);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,200,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tip2.handX - 24, tip2.handY + 14);
  ctx.quadraticCurveTo(tip2.cx, tip2.cy - 2, tip2.tx, tip2.ty);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = mix('#8a94a0', '#39424c', pal.night * 0.5);
  ctx.beginPath(); ctx.arc(tip2.handX - 8, tip2.handY + 13, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath(); ctx.arc(tip2.handX - 8, tip2.handY + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  if (view.reeling) {
    const a = t * 14;
    ctx.strokeStyle = '#cfd8de';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tip2.handX - 8, tip2.handY + 13);
    ctx.lineTo(tip2.handX - 8 + Math.cos(a) * 11, tip2.handY + 13 + Math.sin(a) * 11);
    ctx.stroke();
  }
}

// Splashes, ripples and sparkles.
export class Particles {
  constructor() { this.items = []; this.ripples = []; }
  splash(x, y, n = 16, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const v = (60 + Math.random() * 150) * power;
      this.items.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0, max: 0.45 + Math.random() * 0.4, r: 1.6 + Math.random() * 2.6, kind: 'drop',
      });
    }
    this.ripple(x, y, power);
  }
  ripple(x, y, power = 1) {
    this.ripples.push({ x, y, r: 4, max: 34 * power + 14, life: 0 });
  }
  sparkle(x, y, n = 12, colour = '#ffd76a') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 24 + Math.random() * 70;
      this.items.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
        life: 0, max: 0.6 + Math.random() * 0.5, r: 2 + Math.random() * 2.4, kind: 'spark', colour,
      });
    }
  }
  bubbles(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.items.push({
        x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 12, vy: -26 - Math.random() * 30,
        life: 0, max: 0.9 + Math.random() * 0.7, r: 1.6 + Math.random() * 2.8, kind: 'bubble',
      });
    }
  }
  update(dt) {
    for (const p of this.items) {
      p.life += dt;
      if (p.kind === 'drop') p.vy += 620 * dt;
      if (p.kind === 'spark') p.vy += 90 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.items = this.items.filter((p) => p.life < p.max);
    for (const r of this.ripples) { r.life += dt; r.r += 46 * dt; }
    this.ripples = this.ripples.filter((r) => r.r < r.max);
  }
  draw(ctx) {
    for (const r of this.ripples) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.globalAlpha = 0.55 * (1 - r.r / r.max);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of this.items) {
      const fade = 1 - p.life / p.max;
      if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(225,245,255,${0.9 * fade})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = `rgba(220,245,255,${0.65 * fade})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = p.colour;
        ctx.globalAlpha = fade;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-p.r, -p.r * 0.32, p.r * 2, p.r * 0.64);
        ctx.fillRect(-p.r * 0.32, -p.r, p.r * 0.64, p.r * 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }
}
