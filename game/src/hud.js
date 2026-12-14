// Interface drawn over the lake: day clock, purse, spots, bait, tension,
// the catch card, and the log / shop / ledger panels.

import { VIEW, SPECIES, SPOTS, BAITS, RODS, LINES, RARITY_NAMES, phaseAt } from './config.js';
import { drawFish, fishLengthPx } from './fish-art.js';
import { clockLabel, creelValue, creelKg, logProgress } from './state.js';

const W = VIEW.w, H = VIEW.h;
const INK = '#f4ead2';
const GOLD = '#e8b34b';
const PANEL = 'rgba(14,36,46,0.92)';
const PANEL_EDGE = 'rgba(232,179,75,0.55)';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, { font = '600 17px "Segoe UI", system-ui, sans-serif', colour = INK, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.globalAlpha = alpha;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawTopBar(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 58);
  grad.addColorStop(0, 'rgba(10,28,38,0.88)');
  grad.addColorStop(1, 'rgba(10,28,38,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, 58, W, 1.6);

  text(ctx, 'LANTERN TIDE', 22, 38, { font: '700 24px Georgia, serif', colour: GOLD });
  const phase = phaseAt(state.hour);
  text(ctx, `Day ${state.day}`, 238, 37, { font: '700 19px Georgia, serif' });
  text(ctx, `${clockLabel(state)} · ${phase.label}`, 316, 37, { colour: '#cfe3ea' });
  text(ctx, state.weather.name, 486, 37, { colour: '#a9c8d4', font: '600 15px "Segoe UI", sans-serif' });

  // Day progress arc: sun travelling to the lantern.
  const dayT = Math.max(0, Math.min(1, (state.hour - 6) / 16));
  ctx.strokeStyle = 'rgba(244,234,210,0.35)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(640, 44, 30, Math.PI, Math.PI * 2);
  ctx.stroke();
  const a = Math.PI + dayT * Math.PI;
  ctx.fillStyle = state.hour > 19.4 ? '#e8eef8' : '#ffd76a';
  ctx.beginPath();
  ctx.arc(640 + Math.cos(a) * 30, 44 + Math.sin(a) * 30, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Order from the inn.
  if (state.order) {
    const o = state.order;
    const label = state.orderDone
      ? `Inn order complete — bonus paid`
      : `Order: ${o.count}× ${o.species.name} (${o.got}/${o.count}) +${o.bonus}c`;
    text(ctx, label, 700, 37, { colour: state.orderDone ? '#9fd8a8' : '#f0d9a0', font: '600 15.5px "Segoe UI", sans-serif' });
  }

  // Purse and catch count, right side.
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(1008, 29, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6424';
  ctx.font = '800 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('c', 1008, 33.5);
  text(ctx, `${state.coins}`, 1026, 37, { font: '700 20px Georgia, serif' });
  text(ctx, `Caught today: ${state.creel.length} · ${creelValue(state)}c`, 1258, 37,
    { align: 'right', colour: '#cfe3ea', font: '600 15.5px "Segoe UI", sans-serif' });

  // Feeding frenzy banner: the lake is boiling, cast now.
  if (state.frenzyLeft > 0) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 9);
    const label = `FEEDING FRENZY — everything bites!  ${Math.ceil(state.frenzyLeft)}s`;
    ctx.save();
    ctx.font = '800 17px Georgia, serif';
    const wdt = ctx.measureText(label).width + 52;
    const x = (W - wdt) / 2;
    ctx.globalAlpha = pulse;
    roundRect(ctx, x, 68, wdt, 38, 19);
    const grad = ctx.createLinearGradient(x, 0, x + wdt, 0);
    grad.addColorStop(0, 'rgba(146,52,32,0.94)');
    grad.addColorStop(0.5, 'rgba(196,110,36,0.94)');
    grad.addColorStop(1, 'rgba(146,52,32,0.94)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    text(ctx, label, W / 2, 93, { align: 'center', colour: '#fff3d0', font: '800 17px Georgia, serif' });
    ctx.restore();
  }

  // Landing streak pill, top right under the catch count.
  if (state.streak >= 2) {
    const label = `Streak ×${state.streak} · +${Math.min(5, state.streak - 1) * 10}% tips`;
    ctx.save();
    ctx.font = '800 14.5px "Segoe UI", sans-serif';
    const wdt = ctx.measureText(label).width + 40;
    roundRect(ctx, W - wdt - 18, 68, wdt, 32, 16);
    ctx.fillStyle = 'rgba(120,52,26,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,180,90,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // A little flame.
    const fx = W - wdt + 2, fy = 84;
    ctx.fillStyle = '#ffb36b';
    ctx.beginPath();
    ctx.moveTo(fx, fy + 8);
    ctx.quadraticCurveTo(fx - 6, fy - 2, fx, fy - 11 - Math.sin(t * 11) * 2);
    ctx.quadraticCurveTo(fx + 6, fy - 2, fx, fy + 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 4, 2.6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, W - 32, 89, { align: 'right', colour: '#ffe3b0', font: '800 14.5px "Segoe UI", sans-serif' });
    ctx.restore();
  }
}

export function drawBottomBar(ctx, state, fishing) {
  const y = H - 54;
  const grad = ctx.createLinearGradient(0, y, 0, H);
  grad.addColorStop(0, 'rgba(10,28,38,0.55)');
  grad.addColorStop(0.35, 'rgba(10,28,38,0.88)');
  grad.addColorStop(1, 'rgba(10,28,38,0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, W, 54);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(0, y, W, 1.6);

  // Spot tabs: four spots, one lake.
  let x = 14;
  for (const spot of SPOTS) {
    const active = state.spot.id === spot.id;
    const wdt = 140;
    roundRect(ctx, x, y + 10, wdt, 34, 9);
    ctx.fillStyle = active ? 'rgba(232,179,75,0.92)' : 'rgba(244,234,210,0.13)';
    ctx.fill();
    const lucky = state.luckySpot && state.luckySpot.id === spot.id;
    text(ctx, `${lucky ? '★ ' : ''}${spot.key}  ${spot.name}`, x + wdt / 2, y + 32, {
      align: 'center', colour: active ? '#2c2110' : (lucky ? '#ffd76a' : INK),
      font: '700 14px "Segoe UI", sans-serif',
    });
    x += wdt + 8;
  }

  // Bait selector.
  const bait = BAITS.find((b) => b.id === state.bait);
  const count = bait.consumable ? `× ${state.baitCounts[state.bait]}` : 'kept';
  roundRect(ctx, 612, y + 10, 188, 34, 9);
  ctx.fillStyle = 'rgba(244,234,210,0.13)';
  ctx.fill();
  text(ctx, `Q  ${bait.name}  ${count}`, 706, y + 32, { align: 'center', font: '700 14.5px "Segoe UI", sans-serif' });

  text(ctx, `${state.rod.name} · ${state.line.name}`, 814, y + 32, { colour: '#a9c8d4', font: '600 14px "Segoe UI", sans-serif' });
  text(ctx, 'B shop · L log · H help · M sound', 1258, y + 32, {
    align: 'right', colour: '#8fb2c0', font: '600 14px "Segoe UI", sans-serif',
  });
  void fishing;
}

export function drawPrompt(ctx, state, fishing, t) {
  let prompt = '';
  if (state.panel) prompt = '';
  else if (fishing.mode === 'idle') prompt = state.frenzyLeft > 0
    ? 'The lake is boiling — cast into the frenzy!'
    : 'Hold SPACE or mouse to charge your cast — release to throw';
  else if (fishing.mode === 'charging') prompt = 'Release to cast… farther water holds bigger fish';
  else if (fishing.mode === 'waiting') prompt = state.frenzyLeft > 0
    ? 'They are fighting over it — strike on the plunge!'
    : 'Watch the bobber. Nibbles telegraph — strike only on the plunge';
  else if (fishing.mode === 'bite') prompt = 'NOW! Press SPACE to set the hook!';
  else if (fishing.mode === 'fighting') {
    const h = fishing.hooked;
    prompt = h.stage === 'telegraph' ? 'It is about to surge — ease off!'
      : h.stage === 'surge' ? 'Surging! Release to give line, or risk the snap'
      : 'Hold to reel it in. Mind the tension.';
  }
  if (!prompt) return;
  const urgent = fishing.mode === 'bite';
  ctx.save();
  ctx.font = urgent ? '800 23px Georgia, serif' : '600 18px Georgia, serif';
  const wdt = ctx.measureText(prompt).width + 44;
  const x = (W - wdt) / 2, y = H - 108;
  roundRect(ctx, x, y, wdt, 40, 20);
  ctx.fillStyle = urgent ? 'rgba(146,52,32,0.92)' : 'rgba(10,28,38,0.78)';
  ctx.fill();
  ctx.strokeStyle = urgent ? '#ffd76a' : PANEL_EDGE;
  ctx.lineWidth = urgent ? 2.2 : 1.4;
  ctx.stroke();
  if (urgent) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 16);
    roundRect(ctx, x - 4, y - 4, wdt + 8, 48, 24);
    ctx.strokeStyle = '#ffd76a';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  text(ctx, prompt, W / 2, y + 27, {
    align: 'center', colour: urgent ? '#ffe9b0' : INK,
    font: urgent ? '800 23px Georgia, serif' : '600 18px Georgia, serif',
  });
  ctx.restore();
}

export function drawChargeMeter(ctx, fishing) {
  if (fishing.mode !== 'charging') return;
  const x = 330, y = 150, wdt = 26, hgt = 190;
  panel(ctx, x - 12, y - 34, wdt + 24, hgt + 74);
  text(ctx, 'CAST', x + wdt / 2, y - 12, { align: 'center', font: '700 13px "Segoe UI", sans-serif', colour: GOLD });
  roundRect(ctx, x, y, wdt, hgt, 8);
  ctx.fillStyle = 'rgba(244,234,210,0.14)';
  ctx.fill();
  const fill = (fishing.power / 100) * hgt;
  const grad = ctx.createLinearGradient(0, y + hgt, 0, y);
  grad.addColorStop(0, '#7fc46b');
  grad.addColorStop(0.65, '#e8b34b');
  grad.addColorStop(1, '#e86a4b');
  roundRect(ctx, x, y + hgt - fill, wdt, fill, 8);
  ctx.fillStyle = grad;
  ctx.fill();
  // King Carp water marker.
  const ky = y + hgt - 0.72 * hgt;
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 6, ky); ctx.lineTo(x + wdt + 6, ky); ctx.stroke();
  text(ctx, 'king water', x + wdt / 2, ky - 7, { align: 'center', font: '600 11px "Segoe UI", sans-serif', colour: '#ffd76a' });
  text(ctx, `${Math.round(fishing.power)}%`, x + wdt / 2, y + hgt + 26, {
    align: 'center', font: '700 16px Georgia, serif',
  });
}

export function drawTensionMeter(ctx, state, fishing, t) {
  if (fishing.mode !== 'fighting' || !fishing.hooked) return;
  const h = fishing.hooked;
  const cap = state.line.cap;
  const trophy = h.kg >= h.species.maxKg * 0.85;
  const x = 356, y = H - 174, wdt = 468, hgt = 24;
  panel(ctx, x - 118, y - 52, wdt + 146, 104);
  // Portrait medallion: who is on the line, at a glance.
  const pool = ctx.createRadialGradient(x - 62, y - 2, 4, x - 62, y - 2, 52);
  pool.addColorStop(0, 'rgba(110,190,220,0.55)');
  pool.addColorStop(1, 'rgba(20,70,95,0.25)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.arc(x - 62, y - 2, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = trophy ? '#ffd76a' : PANEL_EDGE;
  ctx.lineWidth = trophy ? 2.6 : 1.6;
  ctx.stroke();
  drawFish(ctx, h.species, x - 62, y - 2 + Math.sin(t * 6) * 2.4, 82,
    Math.sin(t * 7) * 0.1, { tailPhase: t * 13, mouthOpen: 0.8, aura: trophy ? 'gold' : null });

  const stars = '★'.repeat(h.species.rarity) + '☆'.repeat(5 - h.species.rarity);
  text(ctx, `${h.species.name} · ${h.kg.toFixed(2)} kg${trophy ? ' · TROPHY' : ''}`, x, y - 26, {
    font: '800 17px Georgia, serif', colour: trophy ? '#ffd76a' : GOLD,
  });
  text(ctx, stars, x + wdt, y - 26, {
    align: 'right', colour: '#e8b34b', font: '15px Georgia, serif',
  });
  text(ctx, 'LINE TENSION', x, y - 6, {
    font: '700 12px "Segoe UI", sans-serif', colour: '#a9c8d4',
  });
  text(ctx, `${Math.max(0, Math.round(h.dist / 9))} m out`, x + wdt, y - 6, {
    align: 'right', colour: '#cfe3ea', font: '700 13.5px "Segoe UI", sans-serif',
  });

  roundRect(ctx, x, y, wdt, hgt, 11);
  ctx.fillStyle = 'rgba(244,234,210,0.14)';
  ctx.fill();
  const frac = Math.min(1, h.tension / cap);
  const grad = ctx.createLinearGradient(x, 0, x + wdt, 0);
  grad.addColorStop(0, '#7fc46b');
  grad.addColorStop(0.6, '#e8b34b');
  grad.addColorStop(0.85, '#e86a4b');
  grad.addColorStop(1, '#d93b2b');
  ctx.save();
  roundRect(ctx, x, y, wdt, hgt, 11);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, Math.max(16, wdt * frac), hgt);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x, y, Math.max(16, wdt * frac), hgt * 0.42);
  ctx.fillStyle = 'rgba(217,59,43,0.4)';
  ctx.fillRect(x + wdt * 0.88, y, wdt * 0.12, hgt);
  ctx.restore();
  text(ctx, 'SNAP', x + wdt * 0.94, y + 17, {
    align: 'center', font: '800 11.5px "Segoe UI", sans-serif', colour: '#ffd0c4',
  });
  if (h.tension > cap * 0.82) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 18);
    roundRect(ctx, x - 4, y - 4, wdt + 8, hgt + 8, 14);
    ctx.strokeStyle = '#ff6a55';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
    // Danger vignette breathing at the frame edges.
    const danger = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.92);
    danger.addColorStop(0, 'rgba(200,40,24,0)');
    danger.addColorStop(1, `rgba(200,40,24,${0.16 + 0.1 * Math.sin(t * 14)})`);
    ctx.fillStyle = danger;
    ctx.fillRect(0, 0, W, H);
  }

  // Bottom row: fish strength, and the road home to the dock.
  text(ctx, 'fish strength', x, y + 44, { colour: '#a9c8d4', font: '600 12.5px "Segoe UI", sans-serif' });
  roundRect(ctx, x + 94, y + 34, 150, 10, 5);
  ctx.fillStyle = 'rgba(244,234,210,0.14)';
  ctx.fill();
  roundRect(ctx, x + 94, y + 34, 150 * Math.min(1, h.stamina), 10, 5);
  ctx.fillStyle = '#8fc8dd';
  ctx.fill();

  const roadX = x + 268, roadW = wdt - 268;
  text(ctx, 'to the dock', roadX, y + 44, { colour: '#a9c8d4', font: '600 12.5px "Segoe UI", sans-serif' });
  const trackX = roadX + 72, trackW = roadW - 72;
  roundRect(ctx, trackX, y + 36, trackW, 6, 3);
  ctx.fillStyle = 'rgba(244,234,210,0.18)';
  ctx.fill();
  const home = Math.max(0, Math.min(1, 1 - h.dist / 900));
  roundRect(ctx, trackX, y + 36, trackW * home, 6, 3);
  ctx.fillStyle = '#e8b34b';
  ctx.fill();
  drawFish(ctx, h.species, trackX + trackW * home, y + 39, 30, Math.PI,
    { tailPhase: t * 12, flip: true });
}

export function drawToast(ctx, state, now) {
  if (!state.message || now > state.messageUntil) return;
  const fade = Math.min(1, (state.messageUntil - now) / 0.5);
  ctx.save();
  ctx.font = '600 19px Georgia, serif';
  const wdt = ctx.measureText(state.message).width + 48;
  const x = (W - wdt) / 2, y = 76;
  ctx.globalAlpha = fade;
  roundRect(ctx, x, y, wdt, 42, 21);
  ctx.fillStyle = 'rgba(10,28,38,0.85)';
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, state.message, W / 2, y + 28, { align: 'center', font: '600 19px Georgia, serif' });
  ctx.restore();
}

export function drawCatchCard(ctx, card, t) {
  if (!card) return;
  const { species, kg, value, isNew, isBest, orderPaid, trophy, streak, streakBonus } = card;
  const wdt = 430, hgt = 252;
  const x = W - wdt - 36, y = 104;
  const slide = Math.min(1, card.age / 0.32);
  const ease = 1 - Math.pow(1 - slide, 3);
  ctx.save();
  ctx.translate((1 - ease) * 60, 0);
  ctx.globalAlpha = ease;
  panel(ctx, x, y, wdt, hgt);
  // Rarity ribbon.
  const rarityColours = ['', '#9db8a4', '#7fc4dd', '#c49ae0', '#f0a13c', '#ffd76a'];
  ctx.fillStyle = rarityColours[species.rarity];
  roundRect(ctx, x, y, wdt, 8, 4);
  ctx.fill();

  text(ctx, trophy ? 'TROPHY CATCH!' : 'CAUGHT!', x + 24, y + 44, {
    font: '800 21px Georgia, serif', colour: trophy ? '#ffd76a' : GOLD,
  });
  if (trophy) {
    roundRect(ctx, x + 206, y + 22, 118, 28, 14);
    ctx.fillStyle = '#8a6424';
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, '★ ×1.6 VALUE', x + 265, y + 41, {
      align: 'center', font: '800 13.5px "Segoe UI", sans-serif', colour: '#ffe9a8',
    });
  } else if (isNew) {
    roundRect(ctx, x + 132, y + 22, 86, 28, 14);
    ctx.fillStyle = '#c65b3f';
    ctx.fill();
    text(ctx, 'NEW LOG', x + 175, y + 41, { align: 'center', font: '800 14px "Segoe UI", sans-serif', colour: '#fff4e0' });
  } else if (isBest) {
    roundRect(ctx, x + 132, y + 22, 104, 28, 14);
    ctx.fillStyle = '#3f7d5c';
    ctx.fill();
    text(ctx, 'PERSONAL BEST', x + 184, y + 41, { align: 'center', font: '800 13px "Segoe UI", sans-serif', colour: '#eafff0' });
  }

  // Portrait in a little pool of water.
  const poolGrad = ctx.createLinearGradient(0, y + 58, 0, y + 168);
  poolGrad.addColorStop(0, 'rgba(90,170,200,0.5)');
  poolGrad.addColorStop(1, 'rgba(20,70,95,0.65)');
  roundRect(ctx, x + 20, y + 58, 238, 112, 12);
  ctx.fillStyle = poolGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,210,0.25)';
  ctx.stroke();
  const len = Math.min(210, fishLengthPx(kg) * 1.22);
  drawFish(ctx, species, x + 139, y + 114 + Math.sin(t * 3) * 3, len, Math.sin(t * 2.2) * 0.07,
    { tailPhase: t * 9, mouthOpen: 0.35 + 0.3 * Math.sin(t * 4), aura: trophy ? 'gold' : null });

  text(ctx, species.name, x + 278, y + 88, { font: '700 25px Georgia, serif' });
  const stars = '★'.repeat(species.rarity) + '☆'.repeat(5 - species.rarity);
  text(ctx, stars, x + 278, y + 114, { colour: rarityColours[species.rarity], font: '17px Georgia, serif' });
  text(ctx, RARITY_NAMES[species.rarity], x + 278, y + 136, { colour: '#a9c8d4', font: '600 13.5px "Segoe UI", sans-serif' });
  const cm = Math.round(14 + Math.cbrt(kg) * 30);
  text(ctx, `${kg.toFixed(2)} kg · ${cm} cm`, x + 278, y + 162, { font: '700 18px Georgia, serif' });

  text(ctx, species.blurb, x + 24, y + 196, { colour: '#cfe3ea', font: 'italic 15.5px Georgia, serif' });
  text(ctx, `Worth ${value}c at the shop`, x + 24, y + 226, { colour: GOLD, font: '700 16.5px "Segoe UI", sans-serif' });
  if (streakBonus > 0) {
    text(ctx, `Streak ×${streak} tip +${streakBonus}c`, x + wdt - 24, y + 200, {
      align: 'right', colour: '#ffb36b', font: '700 15px "Segoe UI", sans-serif',
    });
  }
  if (orderPaid > 0) {
    text(ctx, `Order complete! +${orderPaid}c`, x + wdt - 24, y + 226, {
      align: 'right', colour: '#9fd8a8', font: '700 15.5px "Segoe UI", sans-serif',
    });
  }
  ctx.restore();
}

export function drawTitleCard(ctx, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const wdt = 620, hgt = 196, x = (W - wdt) / 2, y = 118;
  panel(ctx, x, y, wdt, hgt);
  text(ctx, 'Lantern Tide', W / 2, y + 66, { align: 'center', font: '700 52px Georgia, serif', colour: GOLD });
  text(ctx, 'One lake, four spots, twelve fish — and the light changes everything.', W / 2, y + 102, {
    align: 'center', font: 'italic 17.5px Georgia, serif', colour: '#cfe3ea',
  });
  text(ctx, 'Hold SPACE to charge a cast. Read the nibble. Mind the tension.', W / 2, y + 134, {
    align: 'center', font: '600 16.5px "Segoe UI", sans-serif',
  });
  text(ctx, 'Sell the creel, upgrade your gear, fill the log, chase the Old King Carp.', W / 2, y + 160, {
    align: 'center', font: '600 16.5px "Segoe UI", sans-serif', colour: '#a9c8d4',
  });
  ctx.restore();
}

// --- panels ------------------------------------------------------------------

export function drawPanel(ctx, state, t) {
  if (!state.panel) return;
  ctx.fillStyle = 'rgba(6,18,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  if (state.panel === 'log') drawLogPanel(ctx, state, t);
  else if (state.panel === 'shop') drawShopPanel(ctx, state, t);
  else if (state.panel === 'help') drawHelpPanel(ctx, state);
  else if (state.panel === 'ledger') drawLedgerPanel(ctx, state, t);
}

function panelHeader(ctx, x, y, wdt, title, subtitle) {
  text(ctx, title, x + 30, y + 48, { font: '700 30px Georgia, serif', colour: GOLD });
  if (subtitle) text(ctx, subtitle, x + 30, y + 76, { colour: '#a9c8d4', font: '600 15px "Segoe UI", sans-serif' });
  text(ctx, 'ESC to close', x + wdt - 30, y + 48, { align: 'right', colour: '#8fb2c0', font: '600 14px "Segoe UI", sans-serif' });
}

function drawLogPanel(ctx, state, t) {
  const wdt = 920, hgt = 540, x = (W - wdt) / 2, y = 84;
  panel(ctx, x, y, wdt, hgt);
  const prog = logProgress(state);
  panelHeader(ctx, x, y, wdt, 'The Catch Log',
    `${prog.found} of ${prog.total} species · ${state.totalCaught} fish all told · ${state.trophies || 0} trophies · best streak ×${state.bestStreak || 0}`);
  // Collection progress bar under the header.
  roundRect(ctx, x + 30, y + 84, wdt - 60, 9, 5);
  ctx.fillStyle = 'rgba(244,234,210,0.14)';
  ctx.fill();
  const pgrad = ctx.createLinearGradient(x + 30, 0, x + wdt - 30, 0);
  pgrad.addColorStop(0, '#7fc4dd');
  pgrad.addColorStop(1, '#ffd76a');
  roundRect(ctx, x + 30, y + 84, (wdt - 60) * (prog.found / prog.total), 9, 5);
  ctx.fillStyle = pgrad;
  ctx.fill();
  const cols = 4, cellW = (wdt - 60) / cols, cellH = 142;
  SPECIES.forEach((sp, i) => {
    const cx = x + 30 + (i % cols) * cellW;
    const cy = y + 104 + Math.floor(i / cols) * cellH;
    const entry = state.log[sp.id];
    const found = entry && entry.count > 0;
    roundRect(ctx, cx + 6, cy, cellW - 12, cellH - 12, 12);
    ctx.fillStyle = found ? 'rgba(70,130,160,0.28)' : 'rgba(244,234,210,0.06)';
    ctx.fill();
    ctx.strokeStyle = found ? 'rgba(232,179,75,0.4)' : 'rgba(244,234,210,0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawFish(ctx, sp, cx + cellW / 2, cy + 38, Math.min(126, fishLengthPx((sp.minKg + sp.maxKg) / 2) * 1.12),
      0, { tailPhase: t * 5 + i, silhouette: !found, alpha: found ? 1 : 0.8,
        aura: found && entry.trophies > 0 ? 'gold' : null });
    if (found && entry.trophies > 0) {
      roundRect(ctx, cx + cellW - 62, cy + 8, 48, 22, 11);
      ctx.fillStyle = 'rgba(138,100,36,0.95)';
      ctx.fill();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      text(ctx, `★ ×${entry.trophies}`, cx + cellW - 38, cy + 24, {
        align: 'center', colour: '#ffe9a8', font: '800 12.5px "Segoe UI", sans-serif',
      });
    }
    text(ctx, found ? sp.name : '· · ·', cx + cellW / 2, cy + 88, {
      align: 'center', font: '700 16.5px Georgia, serif', colour: found ? INK : '#7d97a4',
    });
    const stars = '★'.repeat(sp.rarity) + '☆'.repeat(5 - sp.rarity);
    text(ctx, stars, cx + cellW / 2, cy + 107, { align: 'center', colour: '#e8b34b', font: '12px Georgia, serif' });
    if (found) {
      text(ctx, `× ${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, cx + cellW / 2, cy + 127, {
        align: 'center', colour: '#cfe3ea', font: '600 13px "Segoe UI", sans-serif',
      });
    } else {
      const where = sp.spots.length >= SPOTS.length ? 'Every spot — far casts, dawn & dusk'
        : sp.spots.map((id) => SPOTS.find((s) => s.id === id).name).join(' / ');
      text(ctx, where, cx + cellW / 2, cy + 124, {
        align: 'center', colour: '#7d97a4', font: '600 11.5px "Segoe UI", sans-serif',
      });
    }
  });
}

const SHOP_TABS = [
  { id: 'bait', label: 'Bait & Lures' },
  { id: 'rod', label: 'Rods' },
  { id: 'line', label: 'Lines' },
];

export function shopRows(state) {
  if (state.shopTab === 'bait') {
    return BAITS.map((b) => {
      const fans = SPECIES.filter((sp) => sp.baits[b.id]).length;
      const best = SPECIES.filter((sp) => (sp.baits[b.id] || 0) >= 3).map((sp) => sp.name);
      return {
        id: `bait:${b.id}`, kind: 'bait', name: b.consumable ? `${b.name} ×5` : b.name,
        note: best.length ? `Loved by ${best.slice(0, 3).join(', ')}` : b.note,
        price: b.consumable ? b.price * 5 : b.price,
        status: b.consumable ? `have × ${state.baitCounts[b.id]}` : (state.baitCounts.spoon > 0 ? 'owned' : ''),
        canBuy: b.consumable || state.baitCounts.spoon === 0,
        stats: [{ label: 'Appeal', v: fans / SPECIES.length }],
      };
    });
  }
  if (state.shopTab === 'rod') {
    return RODS.map((r) => ({
      id: `rod:${r.id}`, kind: 'rod', name: r.name, note: r.note, price: r.price,
      status: state.rod.id === r.id ? 'equipped' : state.ownedRods.includes(r.id) ? 'owned — click to equip' : '',
      canBuy: !state.ownedRods.includes(r.id),
      equip: state.ownedRods.includes(r.id) && state.rod.id !== r.id,
      stats: [{ label: 'Cast', v: r.cast / 1.34 }, { label: 'Reel', v: r.reel / 1.45 }],
    }));
  }
  return LINES.map((l) => ({
    id: `line:${l.id}`, kind: 'line', name: l.name, note: l.note, price: l.price,
    status: state.line.id === l.id ? 'equipped' : state.ownedLines.includes(l.id) ? 'owned — click to equip' : '',
    canBuy: !state.ownedLines.includes(l.id),
    equip: state.ownedLines.includes(l.id) && state.line.id !== l.id,
    stats: [{ label: 'Strength', v: l.cap / 140 }, { label: 'Forgive', v: l.forgive / 1.8 }],
  }));
}

// Little painted icons for the shop shelves.
function drawShopIcon(ctx, kind, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'rod') {
    ctx.strokeStyle = id === 'master' ? '#ffd76a' : id === 'carbon' ? '#9fd8e8' : '#c9a35c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 22);
    ctx.quadraticCurveTo(2, -6, 26, -24);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,255,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.quadraticCurveTo(30, -4, 24, 12);
    ctx.stroke();
    ctx.fillStyle = '#e84c3d';
    ctx.beginPath(); ctx.arc(24, 15, 4.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdf6ec';
    ctx.beginPath(); ctx.arc(24, 15, 4.4, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#8a94a0';
    ctx.beginPath(); ctx.arc(-14, 14, 6.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'line') {
    ctx.fillStyle = '#7d5c3a';
    ctx.fillRect(-15, -20, 30, 7);
    ctx.fillRect(-15, 13, 30, 7);
    const thread = id === 'silksteel' ? '#ffd76a' : id === 'braided' ? '#9fd8a8' : '#e8e2d4';
    ctx.fillStyle = thread;
    ctx.fillRect(-12, -13, 24, 26);
    ctx.strokeStyle = 'rgba(30,40,50,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-12, -9 + i * 5.5);
      ctx.lineTo(12, -6 + i * 5.5);
      ctx.stroke();
    }
    ctx.strokeStyle = thread;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.quadraticCurveTo(28, 2, 30, -14);
    ctx.stroke();
  } else if (id === 'spoon') {
    const grad = ctx.createLinearGradient(-14, -20, 16, 22);
    grad.addColorStop(0, '#ffe9a8');
    grad.addColorStop(0.55, '#e8b34b');
    grad.addColorStop(1, '#a87c2c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 22, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, -6, 4.5, 11, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cfd8de';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(8, 20);
    ctx.quadraticCurveTo(16, 28, 10, 32);
    ctx.stroke();
  } else {
    // Bait jar with its contents.
    ctx.fillStyle = 'rgba(170,215,235,0.35)';
    roundRect(ctx, -15, -14, 30, 36, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,240,250,0.7)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#8a6424';
    ctx.fillRect(-16, -20, 32, 8);
    if (id === 'worm') {
      ctx.strokeStyle = '#d98a7a';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      for (const [ox, oy, ph] of [[-5, 4, 0], [5, 12, 2], [-2, 18, 4]]) {
        ctx.beginPath();
        ctx.moveTo(ox - 8, oy);
        ctx.quadraticCurveTo(ox, oy - 6 + ph, ox + 8, oy);
        ctx.stroke();
      }
    } else if (id === 'shrimp') {
      ctx.strokeStyle = '#f0a08a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (const [ox, oy] of [[-3, 2], [4, 14]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 8, Math.PI * 0.2, Math.PI * 1.45);
        ctx.stroke();
      }
    } else {
      const glow = ctx.createRadialGradient(0, 4, 2, 0, 4, 24);
      glow.addColorStop(0, 'rgba(170,255,190,0.9)');
      glow.addColorStop(1, 'rgba(170,255,190,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 4, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c8ffd8';
      for (const [ox, oy] of [[-6, 0], [5, 8], [-2, 16]]) {
        ctx.beginPath(); ctx.ellipse(ox, oy, 6, 3.6, 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawShopPanel(ctx, state, t) {
  const wdt = 860, hgt = 540, x = (W - wdt) / 2, y = 84;
  panel(ctx, x, y, wdt, hgt);
  panelHeader(ctx, x, y, wdt, 'Tackle Shop',
    `Purse: ${state.coins}c · creel holds ${state.creel.length} fish worth ${creelValue(state)}c`);
  // Sell button.
  const sellW = 250;
  roundRect(ctx, x + wdt - sellW - 30, y + 88, sellW, 44, 11);
  ctx.fillStyle = state.creel.length ? 'rgba(232,179,75,0.95)' : 'rgba(244,234,210,0.14)';
  ctx.fill();
  text(ctx, state.creel.length ? `Sell creel · +${creelValue(state)}c` : 'Creel is empty',
    x + wdt - sellW / 2 - 30, y + 116, {
      align: 'center', font: '800 16.5px "Segoe UI", sans-serif',
      colour: state.creel.length ? '#2c2110' : '#8fb2c0',
    });
  // Tabs.
  let tx = x + 30;
  for (const tab of SHOP_TABS) {
    const active = state.shopTab === tab.id;
    roundRect(ctx, tx, y + 88, 150, 44, 11);
    ctx.fillStyle = active ? 'rgba(232,179,75,0.92)' : 'rgba(244,234,210,0.13)';
    ctx.fill();
    text(ctx, tab.label, tx + 75, y + 116, {
      align: 'center', font: '700 15.5px "Segoe UI", sans-serif',
      colour: active ? '#2c2110' : INK,
    });
    tx += 162;
  }
  // Rows.
  const rows = shopRows(state);
  rows.forEach((row, i) => {
    const ry = y + 152 + i * 88;
    roundRect(ctx, x + 30, ry, wdt - 60, 76, 12);
    ctx.fillStyle = 'rgba(244,234,210,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawShopIcon(ctx, row.kind, row.id.split(':')[1], x + 74, ry + 38);
    text(ctx, row.name, x + 122, ry + 34, { font: '700 20px Georgia, serif' });
    text(ctx, row.note, x + 122, ry + 60, { colour: '#a9c8d4', font: '600 14px "Segoe UI", sans-serif' });
    // Stat bars: what this gear actually changes.
    (row.stats || []).forEach((stat, si) => {
      const sy = ry + 24 + si * 26;
      text(ctx, stat.label, x + 452, sy + 4, {
        align: 'right', colour: '#8fb2c0', font: '700 12px "Segoe UI", sans-serif',
      });
      roundRect(ctx, x + 462, sy - 6, 128, 11, 6);
      ctx.fillStyle = 'rgba(244,234,210,0.14)';
      ctx.fill();
      const sgrad = ctx.createLinearGradient(x + 462, 0, x + 590, 0);
      sgrad.addColorStop(0, '#7fc4dd');
      sgrad.addColorStop(1, '#ffd76a');
      roundRect(ctx, x + 462, sy - 6, 128 * Math.min(1, stat.v), 11, 6);
      ctx.fillStyle = sgrad;
      ctx.fill();
    });
    if (row.status) {
      text(ctx, row.status, x + wdt - 210, ry + 34, {
        align: 'right', colour: '#9fd8a8', font: '700 14.5px "Segoe UI", sans-serif',
      });
    }
    const label = row.equip ? 'EQUIP' : row.canBuy ? `${row.price}c` : '—';
    const afford = row.equip || state.coins >= row.price;
    roundRect(ctx, x + wdt - 176, ry + 16, 116, 44, 10);
    ctx.fillStyle = row.canBuy || row.equip
      ? (afford ? 'rgba(95,160,110,0.95)' : 'rgba(160,90,80,0.7)')
      : 'rgba(244,234,210,0.12)';
    ctx.fill();
    text(ctx, label, x + wdt - 118, ry + 45, {
      align: 'center', font: '800 17px Georgia, serif', colour: '#fff8ea',
    });
  });
  text(ctx, 'Gear changes the cast: rods reach farther water, lines forgive a surge, bait chooses the guest.',
    x + wdt / 2, y + hgt - 24, { align: 'center', colour: '#8fb2c0', font: 'italic 14.5px Georgia, serif' });
  void t;
}

function drawHelpPanel(ctx, state) {
  const wdt = 780, hgt = 540, x = (W - wdt) / 2, y = 84;
  panel(ctx, x, y, wdt, hgt);
  panelHeader(ctx, x, y, wdt, 'How to Fish', 'Read the water, not the button.');
  const lines = [
    ['Cast', 'Hold SPACE or mouse to charge, release to throw. Farther casts reach deeper, bigger fish — the Old King Carp only takes a long cast at dawn or dusk.'],
    ['Bite', 'Fish approach the bait and nibble first: the bobber dips, … shows. Striking then scares them. When the bobber plunges and ! flashes, press SPACE at once — strike while the ring is gold for a PERFECT HOOK that winds the fish.'],
    ['Fight', 'Hold to reel, release to give line. Tension climbs while you wind — faster in a surge. A shaking fish is about to surge; a jumping fish spikes the line if you keep winding. Pin the tension in the red and the line snaps.'],
    ['Spots & hours', 'Keys 1–4 move between Reed Shallows, Deep Channel, Lantern Pier and the Sunken Wreck, where heavy fish shelter. Species keep hours: dawn and dusk feed, night belongs to the glowing ones. Rain wakes the lake.'],
    ['Frenzy & streaks', 'Now and then the lake erupts in a feeding frenzy: everything bites, and the big ones rise. Land fish back to back to build a streak — the inn tips up to +50%. Trophy-class fish (gold halo) are worth ×1.6. Each day one spot is ★ Lucky Lantern water, where rare fish gather under drifting lanterns.'],
    ['Bait', 'Q cycles bait. Worms for the shallows, shrimp for fine mouths, glow grubs after dark, the golden spoon for pike.'],
    ['Day', 'The day runs 06:00–22:00. Sell the creel at the tackle shop (B), fill the catch log (L), and finish the inn order for a bonus.'],
  ];
  let ly = y + 108;
  for (const [head, body] of lines) {
    text(ctx, head, x + 34, ly, { font: '700 16.5px Georgia, serif', colour: GOLD });
    wrapText(ctx, body, x + 168, ly, wdt - 202, 20);
    ly += 60;
  }
  void state;
}

function wrapText(ctx, str, x, y, maxW, lineH) {
  ctx.save();
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ctx.fillStyle = INK;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, ly);
      line = word; ly += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, ly);
  ctx.restore();
}

function drawLedgerPanel(ctx, state, t) {
  const wdt = 820, hgt = 560, x = (W - wdt) / 2, y = 76;
  panel(ctx, x, y, wdt, hgt);
  panelHeader(ctx, x, y, wdt, `Day ${state.day} — the Ledger`,
    'The lanterns are lit. Here is what the day was worth.');
  const list = [...state.creel].sort((a, b) => b.value - a.value);
  if (!list.length) {
    text(ctx, 'An empty creel. The fish keep their secrets tonight.', x + wdt / 2, y + 190, {
      align: 'center', font: 'italic 19px Georgia, serif', colour: '#a9c8d4',
    });
  }
  list.slice(0, 7).forEach((f, i) => {
    const ry = y + 104 + i * 46;
    roundRect(ctx, x + 30, ry, wdt - 60, 40, 9);
    ctx.fillStyle = i % 2 ? 'rgba(244,234,210,0.05)' : 'rgba(244,234,210,0.1)';
    ctx.fill();
    drawFish(ctx, f.species, x + 92, ry + 20, Math.min(96, fishLengthPx(f.kg)), 0,
      { tailPhase: t * 6 + i });
    text(ctx, f.species.name, x + 168, ry + 27, { font: '700 17px Georgia, serif' });
    text(ctx, `${f.kg.toFixed(2)} kg`, x + wdt - 190, ry + 27, {
      align: 'right', colour: '#cfe3ea', font: '600 15.5px "Segoe UI", sans-serif',
    });
    text(ctx, `${f.value}c`, x + wdt - 56, ry + 27, {
      align: 'right', colour: GOLD, font: '700 16.5px Georgia, serif',
    });
  });
  if (list.length > 7) {
    text(ctx, `…and ${list.length - 7} more in the creel`, x + 34, y + 104 + 7 * 46 + 22, {
      colour: '#a9c8d4', font: '600 14.5px "Segoe UI", sans-serif',
    });
  }
  const totalKg = creelKg(state), totalVal = creelValue(state);
  const best = list[0];
  const summaryY = y + hgt - 118;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 30, summaryY - 26); ctx.lineTo(x + wdt - 30, summaryY - 26); ctx.stroke();
  text(ctx, `${state.creel.length} fish · ${totalKg.toFixed(1)} kg · worth ${totalVal}c`, x + 34, summaryY + 6, {
    font: '700 19px Georgia, serif',
  });
  if (best) {
    text(ctx, `Best: ${best.species.name}, ${best.kg.toFixed(2)} kg`, x + 34, summaryY + 34, {
      colour: '#cfe3ea', font: '600 15.5px "Segoe UI", sans-serif',
    });
  }
  if (state.order) {
    text(ctx, state.orderDone ? `Inn order complete (+${state.order.bonus}c)` : `Inn order unfinished (${state.order.got}/${state.order.count} ${state.order.species.name})`,
      x + wdt - 34, summaryY + 6, {
        align: 'right', colour: state.orderDone ? '#9fd8a8' : '#d8a08a',
        font: '700 15.5px "Segoe UI", sans-serif',
      });
  }
  const prog = logProgress(state);
  text(ctx, `Log: ${prog.found}/${prog.total} species · purse ${state.coins}c`, x + wdt - 34, summaryY + 34, {
    align: 'right', colour: '#a9c8d4', font: '600 15px "Segoe UI", sans-serif',
  });
  // Next-day button.
  roundRect(ctx, x + wdt / 2 - 170, y + hgt - 62, 340, 46, 12);
  ctx.fillStyle = 'rgba(232,179,75,0.95)';
  ctx.fill();
  text(ctx, `Sell the creel & start Day ${state.day + 1}`, x + wdt / 2, y + hgt - 32, {
    align: 'center', font: '800 17px "Segoe UI", sans-serif', colour: '#2c2110',
  });
}

// Click routing: returns an action string or null.
export function hitTest(state, mx, my) {
  if (state.panel === 'shop') {
    const wdt = 860, x = (W - wdt) / 2, y = 84;
    if (mx >= x + wdt - 280 && mx <= x + wdt - 30 && my >= y + 88 && my <= y + 132) return 'sell';
    let tx = x + 30;
    for (const tab of SHOP_TABS) {
      if (mx >= tx && mx <= tx + 150 && my >= y + 88 && my <= y + 132) return `tab:${tab.id}`;
      tx += 162;
    }
    const rows = shopRows(state);
    for (let i = 0; i < rows.length; i++) {
      const ry = y + 152 + i * 88;
      if (mx >= x + 30 && mx <= x + wdt - 30 && my >= ry && my <= ry + 76) return `buy:${rows[i].id}`;
    }
    return null;
  }
  if (state.panel === 'ledger') {
    const wdt = 820, hgt = 560, x = (W - wdt) / 2, y = 76;
    if (mx >= x + wdt / 2 - 170 && mx <= x + wdt / 2 + 170 && my >= y + hgt - 62 && my <= y + hgt - 16) return 'nextDay';
    return null;
  }
  if (state.panel) return null;
  // Bottom bar: spot tabs and bait.
  const y = H - 54;
  if (my >= y + 10 && my <= y + 44) {
    let x = 14;
    for (const spot of SPOTS) {
      if (mx >= x && mx <= x + 140) return `spot:${spot.id}`;
      x += 148;
    }
    if (mx >= 612 && mx <= 800) return 'cycleBait';
  }
  return null;
}
