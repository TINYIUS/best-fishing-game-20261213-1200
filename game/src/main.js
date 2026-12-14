// Lantern Tide — boot, main loop, and the wiring between lake, line and ledger.

import { VIEW, SPOTS, BAITS, RODS, LINES, DAY_END } from './config.js';
import { makeRng, seedFromUrl } from './rng.js';
import { createState, newDay, say, recordCatch, sellCreel, phase, tickFrenzy } from './state.js';
import { drawBackdrop, drawWater, drawSpotDressing, drawDockAndAngler, Particles } from './scene.js';
import { Fishing } from './fishing.js';
import {
  drawTopBar, drawBottomBar, drawPrompt, drawChargeMeter, drawTensionMeter,
  drawToast, drawCatchCard, drawTitleCard, drawPanel, hitTest, shopRows,
} from './hud.js';
import { Input } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const rng = makeRng(seedFromUrl());
const state = createState(rng);
const particles = new Particles();

let now = 0;
let catchCard = null;
let titleAlpha = 1;
let titleDismissed = false;
let ambientTimer = 4;
let lastError = '';

window.addEventListener('error', (e) => { lastError = String(e.message || e.error || 'error'); });

const fishing = new Fishing(state, particles, onFishingEvent);
const staged = stageShot(shotName, state, fishing, particles);
if (staged) titleAlpha = 0;
if (staged && state.shotCatchCard) catchCard = state.shotCatchCard;

function breakStreak() {
  if (state.streak >= 3) {
    fishing.floatText(`Streak ×${state.streak} lost`, 640, 210, '#ff9a7a', 26);
  }
  state.streak = 0;
}

function onFishingEvent(name, data = {}) {
  switch (name) {
    case 'chargeStart': ensureAudio(); titleDismissed = true; sfx.castCharge(); break;
    case 'cast': sfx.cast(); break;
    case 'plip': sfx.plip(); break;
    case 'nibble': sfx.nibble(); break;
    case 'bite': sfx.bite(); break;
    case 'hooked':
      sfx.hook();
      if (data.perfect) sfx.catchChime(3);
      say(state, data.perfect
        ? `Perfect hook — a ${data.species.name}, already winded!`
        : `Hooked — a ${data.species.name}! Play it gently.`, 2.6, now);
      break;
    case 'telegraph': break;
    case 'surge': sfx.surge(); break;
    case 'jump': sfx.jump(); break;
    case 'reelClick': sfx.reelClick(); break;
    case 'snap':
      sfx.snap();
      breakStreak();
      say(state, `The line snapped! The ${data.species.name} keeps the bait.`, 3.6, now);
      break;
    case 'escaped':
      sfx.escape();
      breakStreak();
      say(state, `It threw the hook and is gone.`, 3.2, now);
      break;
    case 'scared':
      sfx.escape();
      breakStreak();
      say(state, `Too soon — you scared the ${data.species.name} off.`, 3.2, now);
      break;
    case 'reelIn': say(state, 'Reeled in. The water settles.', 2.2, now); break;
    case 'missed':
      sfx.escape();
      breakStreak();
      say(state, data.stolen
        ? `Too slow — the ${data.species.name} took your bait.`
        : `Too slow — the ${data.species.name} slipped away.`, 3.4, now);
      break;
    case 'quiet':
      say(state, 'Nothing here wants that bait at this hour. Try another spot, bait, or time.', 4, now);
      break;
    case 'noBait':
      sfx.denied();
      say(state, `No ${BAITS.find((b) => b.id === state.bait).name} left — press Q for another bait, or B for the shop.`, 4, now);
      break;
    case 'landed': {
      sfx.land();
      const result = recordCatch(state, data.species, data.kg);
      sfx.catchChime(data.species.rarity);
      if (result.orderPaid > 0 || result.streakBonus > 0) setTimeout(() => sfx.coin(), 350);
      if (result.trophy) {
        fishing.floatText('TROPHY!', 300, 190, '#ffd76a', 40);
        particles.sparkle(190, 220, 26, '#ffd76a');
      } else if (result.streak >= 3) {
        fishing.floatText(`Streak ×${result.streak}`, 300, 190, '#ffb36b', 30);
      }
      catchCard = { species: data.species, kg: data.kg, ...result, age: 0 };
      break;
    }
    case 'idle': break;
  }
}

function maybeDayEnd() {
  if (state.hour >= DAY_END && fishing.mode === 'idle' && !catchCard && !state.panel) {
    state.panel = 'ledger';
    sfx.ui();
  }
}

function changeSpot(spot) {
  if (state.spot.id === spot.id || fishing.busy() || state.panel) return;
  state.spot = spot;
  state.hour = Math.min(DAY_END, state.hour + 0.5);
  fishing.seedAmbient();
  say(state, state.luckySpot && spot.id === state.luckySpot.id
    ? `★ ${spot.name} — today's Lucky Lantern water. Rare fish gather under the lights!`
    : `${spot.name} — ${spot.note}`, 3.6, now);
  sfx.ui();
  maybeDayEnd();
}

function cycleBait() {
  if (fishing.mode === 'fighting') return;
  const usable = BAITS.filter((b) => !b.consumable ? state.baitCounts.spoon > 0 : state.baitCounts[b.id] > 0);
  if (!usable.length) {
    say(state, 'Out of bait entirely — the tackle shop (B) sells more.', 3.6, now);
    sfx.denied();
    return;
  }
  const idx = usable.findIndex((b) => b.id === state.bait);
  const next = usable[(idx + 1) % usable.length];
  state.bait = next.id;
  say(state, `Bait: ${next.name}${next.consumable ? ` × ${state.baitCounts[next.id]}` : ''} — ${next.note}`, 3, now);
  sfx.ui();
}

function buyRow(rowId) {
  const [kind, id] = rowId.split(':');
  if (kind === 'bait') {
    const bait = BAITS.find((b) => b.id === id);
    const pack = bait.consumable ? 5 : 1;
    const cost = bait.price * pack;
    if (!bait.consumable && state.baitCounts.spoon > 0) return;
    if (state.coins < cost) { sfx.denied(); say(state, 'Not enough coins for that.', 2.6, now); return; }
    state.coins -= cost;
    state.baitCounts[id] += pack;
    state.bait = id;
    sfx.buy();
    say(state, `Bought ${bait.name}${pack > 1 ? ` × ${pack}` : ''}.`, 2.6, now);
  } else if (kind === 'rod' || kind === 'line') {
    const def = (kind === 'rod' ? RODS : LINES).find((d) => d.id === id);
    const owned = kind === 'rod' ? state.ownedRods : state.ownedLines;
    if (owned.includes(id)) {
      if (kind === 'rod') state.rod = def; else state.line = def;
      sfx.ui();
      say(state, `${def.name} equipped.`, 2.4, now);
      return;
    }
    if (state.coins < def.price) { sfx.denied(); say(state, 'Not enough coins for that yet.', 2.6, now); return; }
    state.coins -= def.price;
    owned.push(id);
    if (kind === 'rod') state.rod = def; else state.line = def;
    sfx.buy();
    say(state, `${def.name} bought and equipped. ${def.note}`, 3.2, now);
  }
}

function doAction(action) {
  if (!action) return false;
  ensureAudio();
  if (action === 'sell') {
    if (state.creel.length) {
      const total = sellCreel(state);
      sfx.coin();
      say(state, `Sold the creel for ${total}c.`, 3, now);
    }
    return true;
  }
  if (action.startsWith('tab:')) { state.shopTab = action.slice(4); sfx.ui(); return true; }
  if (action.startsWith('buy:')) { buyRow(action.slice(4)); return true; }
  if (action === 'nextDay') {
    const total = sellCreel(state);
    newDay(state);
    fishing.seedAmbient();
    sfx.coin();
    say(state, `Day ${state.day} — ${state.weather.name}. ${state.weather.note} The inn wants ${state.order.count} × ${state.order.species.name}.`, 5, now);
    if (total > 0) setTimeout(() => sfx.coin(), 250);
    return true;
  }
  if (action.startsWith('spot:')) {
    changeSpot(SPOTS.find((s) => s.id === action.slice(5)));
    return true;
  }
  if (action === 'cycleBait') { cycleBait(); return true; }
  return false;
}

const input = new Input(canvas,
  (code) => {
    ensureAudio();
    if (code === 'Escape') {
      if (state.panel && state.panel !== 'ledger') { state.panel = null; maybeDayEnd(); }
      return;
    }
    if (state.panel === 'ledger') {
      if (code === 'Enter' || code === 'Space') doAction('nextDay');
      return;
    }
    if (code === 'Digit1') changeSpot(SPOTS[0]);
    else if (code === 'Digit2') changeSpot(SPOTS[1]);
    else if (code === 'Digit3') changeSpot(SPOTS[2]);
    else if (code === 'Digit4') changeSpot(SPOTS[3]);
    else if (code === 'KeyQ') cycleBait();
    else if (code === 'KeyB') { state.panel = state.panel === 'shop' ? null : 'shop'; sfx.ui(); if (!state.panel) maybeDayEnd(); }
    else if (code === 'KeyL') { state.panel = state.panel === 'log' ? null : 'log'; sfx.ui(); if (!state.panel) maybeDayEnd(); }
    else if (code === 'KeyH') { state.panel = state.panel === 'help' ? null : 'help'; sfx.ui(); if (!state.panel) maybeDayEnd(); }
    else if (code === 'KeyM') say(state, toggleMute() ? 'Sound off.' : 'Sound on.', 1.8, now);
  },
  (x, y) => doAction(hitTest(state, x, y)),
);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  now += dt;
  const frameInput = input.frame();

  if (titleDismissed && titleAlpha > 0) titleAlpha = Math.max(0, titleAlpha - dt * 1.4);
  if (catchCard) {
    catchCard.age += dt;
    if (catchCard.age > 3.6 || (frameInput.pressed && catchCard.age > 0.5)) {
      catchCard = null;
      maybeDayEnd();
    }
  }

  if (staged) {
    fishing.updateAmbient(dt, now);
    particles.update(dt);
  } else if (!state.panel) {
    const frenzyEvent = tickFrenzy(state, dt);
    if (frenzyEvent === 'start') {
      sfx.frenzy();
      fishing.floatText('FEEDING FRENZY!', 640, 190, '#ffd76a', 44);
      say(state, 'The lake erupts — everything is feeding! Cast now!', 4, now);
      for (let i = 0; i < 6; i++) particles.splash(420 + i * 130, 302, 16, 1.1);
    } else if (frenzyEvent === 'end') {
      say(state, 'The frenzy settles. The lake breathes again.', 3.4, now);
    }
    fishing.update(dt, frameInput, now);
    particles.update(dt);
    maybeDayEnd();
  } else {
    particles.update(dt * 0.4);
  }

  // Ambient wildlife calls.
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = 3 + Math.random() * 6;
    const ph = phase(state).id;
    if (ph === 'dusk' || ph === 'night') sfx.frog();
    else if (state.weather.id !== 'rain') sfx.bird();
  }

  draw(dt);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}

function draw() {
  const pal = drawBackdrop(ctx, state, now);
  drawWater(ctx, state, pal, now);
  drawSpotDressing(ctx, state, pal, now);
  const view = fishing.view();
  const tip = drawDockAndAngler(ctx, state, pal, now, view);
  fishing.draw(ctx, pal, now, tip);
  particles.draw(ctx);

  drawTopBar(ctx, state, now);
  drawBottomBar(ctx, state, fishing);
  drawChargeMeter(ctx, fishing);
  drawTensionMeter(ctx, state, fishing, now);
  drawPrompt(ctx, state, fishing, now);
  drawToast(ctx, state, now);
  drawCatchCard(ctx, catchCard, now);
  drawTitleCard(ctx, titleAlpha);
  drawPanel(ctx, state, now);

  if (lastError) {
    ctx.fillStyle = 'rgba(160,30,20,0.92)';
    ctx.fillRect(0, 60, VIEW.w, 26);
    ctx.fillStyle = '#fff';
    ctx.font = '600 15px monospace';
    ctx.fillText(lastError, 14, 78);
  }
}

if (!staged) {
  say(state, `Day 1 — ${state.weather.name}. The inn wants ${state.order.count} × ${state.order.species.name} (+${state.order.bonus}c). ★ marks today's Lucky Lantern water.`, 5.5, 0);
}
requestAnimationFrame(frame);
