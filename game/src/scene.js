// The lake itself: sky by the hour, far shore, water above and below,
// the dock, and the angler. Dynamic fishing entities live in fishing.js.

import { VIEW } from './config.js';

const W = VIEW.w, H = VIEW.h, SURF = VIEW.surfaceY;

// Palette keyframes across the day; colours lerp between neighbours.
const SKY_KEYS = [
  { h: 6.0, top: '#7d86b8', mid: '#e8a37c', low: '#ffd9a0', water: '#4a7d8c', deep: '#1d4453', hill: '#5d6b8a', shore: '#49655a', sun: '#ffb36b' },
  { h: 8.5, top: '#6db3e8', mid: '#a8d4f0', low: '#e8f4e2', water: '#3f8fae', deep: '#1a4a63', hill: '#6b93a8', shore: '#4d7a5c', sun: '#fff3c4' },
  { h: 12.5, top: '#4fa8e8', mid: '#9fd8f4', low: '#e6f7ee', water: '#35a3c4', deep: '#14506e', hill: '#5d93ad', shore: '#47855f', sun: '#fffbe8' },
  { h: 15.5, top: '#5aa4dc', mid: '#a5cfe8', low: '#f2e8c8', water: '#3a94b4', deep: '#184c66', hill: '#628aa3', shore: '#4a7d5a', sun: '#ffedb8' },
  { h: 18.0, top: '#5a5a9e', mid: '#d97b6c', low: '#ffc98a', water: '#3d6d8a', deep: '#17384c', hill: '#4c5278', shore: '#3c5a4e', sun: '#ff9a52' },
  { h: 19.8, top: '#1c2a52', mid: '#3a4a7d', low: '#7d6a8f', water: '#274b66', deep: '#0d2438', hill: '#2c3757', shore: '#273f3a', sun: '#f4ead0' },
  { h: 22.0, top: '#101c3d', mid: '#26355e', low: '#4a4a72', water: '#1d3d56', deep: '#081a2a', hill: '#1f2a47', shore: '#1d332f', sun: '#f4ead0' },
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
  return pal;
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
  } else {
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

  drawAngler(ctx, state, pal, t, view);
  return rodTip(view);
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
