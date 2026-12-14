// Game state: the day, the purse, the creel, the log, and what is equipped.

import { SPECIES, SPOTS, BAITS, RODS, LINES, WEATHERS, DAY_START, DAY_END, phaseAt } from './config.js';

export function createState(rng) {
  const state = {
    rng,
    day: 1,
    hour: DAY_START,
    weather: WEATHERS[0],
    spot: SPOTS[0],
    coins: 40,
    bait: 'worm',
    baitCounts: { worm: 12, shrimp: 0, glow: 0, spoon: 0 },
    rod: RODS[0],
    line: LINES[0],
    ownedRods: ['bamboo'],
    ownedLines: ['cotton'],
    creel: [],            // today's kept fish: {species, kg, value}
    log: {},              // speciesId -> {count, bestKg}
    totalCaught: 0,
    order: null,
    orderDone: false,
    message: '',
    messageUntil: 0,
    streak: 0,            // fish landed back to back without a loss
    bestStreak: 0,
    luckySpot: SPOTS[2],  // today's Lucky Lantern water: rare fish gather there
    frenzyLeft: 0,        // seconds of feeding frenzy remaining
    frenzyIn: 75,         // seconds until the lake erupts again
    trophies: 0,          // trophy-class fish landed, all time
    panel: null,          // null | 'log' | 'shop' | 'help' | 'ledger'
    shopTab: 'bait',
    paused: false,
  };
  newDay(state, true);
  return state;
}

export function newDay(state, first = false) {
  if (!first) state.day += 1;
  state.hour = DAY_START;
  state.weather = state.rng.weighted([[WEATHERS[0], 5], [WEATHERS[1], 3], [WEATHERS[2], 2]]);
  state.creel = [];
  state.orderDone = false;
  state.order = makeOrder(state);
  state.luckySpot = state.rng.pick(SPOTS);
  state.panel = null;
  state.streak = 0;
  state.frenzyLeft = 0;
  state.frenzyIn = state.rng.range(80, 130);
}

function makeOrder(state) {
  // The inn's daily order: a reachable species, a fair count, a bonus.
  const pool = SPECIES.filter((s) => s.rarity <= 3);
  const sp = state.rng.pick(pool);
  const count = sp.rarity === 1 ? state.rng.int(2, 4) : state.rng.int(1, 2);
  const rawBonus = count * sp.valueKg * ((sp.minKg + sp.maxKg) / 2) * 0.9 + 12;
  const bonus = Math.min(95, Math.round(rawBonus));
  return { species: sp, count, bonus, got: 0 };
}

export function phase(state) { return phaseAt(state.hour); }

export function clockLabel(state) {
  const h = Math.floor(state.hour);
  const m = Math.floor((state.hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function advanceClock(state, hours) {
  state.hour = Math.min(DAY_END, state.hour + hours);
  return state.hour >= DAY_END;
}

export function say(state, text, seconds = 3.2, now = 0) {
  state.message = text;
  state.messageUntil = now + seconds;
}

export function baitDef(state) { return BAITS.find((b) => b.id === state.bait); }
export function hasBait(state) {
  const def = baitDef(state);
  return !def.consumable || state.baitCounts[state.bait] > 0;
}
export function useBait(state) {
  const def = baitDef(state);
  if (def.consumable) state.baitCounts[state.bait] = Math.max(0, state.baitCounts[state.bait] - 1);
}

export function isTrophy(species, kg) {
  // The top slice of a species' weight range is trophy class.
  return kg >= species.maxKg * 0.85;
}

export function recordCatch(state, species, kg) {
  const trophy = isTrophy(species, kg);
  const value = Math.max(1, Math.round(kg * species.valueKg * (trophy ? 1.6 : 1)));
  const entry = state.log[species.id] || { count: 0, bestKg: 0, trophies: 0 };
  const isNew = entry.count === 0;
  const isBest = kg > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, kg);
  if (trophy) { entry.trophies = (entry.trophies || 0) + 1; state.trophies += 1; }
  state.log[species.id] = entry;
  state.creel.push({ species, kg, value, trophy });
  state.totalCaught += 1;
  // A landing streak pays a tip from the inn, capped at +50%.
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  const streakBonus = state.streak >= 2
    ? Math.round(value * Math.min(5, state.streak - 1) * 0.1) : 0;
  if (streakBonus > 0) state.coins += streakBonus;
  let orderPaid = 0;
  if (state.order && !state.orderDone && state.order.species.id === species.id) {
    state.order.got += 1;
    if (state.order.got >= state.order.count) {
      state.orderDone = true;
      orderPaid = state.order.bonus;
      state.coins += orderPaid;
    }
  }
  return { value, isNew, isBest, orderPaid, trophy, streak: state.streak, streakBonus };
}

// The lake erupts now and then: for a short window everything bites,
// and the big ones come up to feed. Returns 'start' | 'end' | null.
export function tickFrenzy(state, dt) {
  if (state.frenzyLeft > 0) {
    state.frenzyLeft -= dt;
    if (state.frenzyLeft <= 0) {
      state.frenzyLeft = 0;
      state.frenzyIn = state.rng.range(105, 165);
      return 'end';
    }
    return null;
  }
  state.frenzyIn -= dt;
  if (state.frenzyIn <= 0) {
    state.frenzyLeft = 35;
    return 'start';
  }
  return null;
}

export function creelValue(state) {
  return state.creel.reduce((sum, f) => sum + f.value, 0);
}
export function creelKg(state) {
  return state.creel.reduce((sum, f) => sum + f.kg, 0);
}

export function sellCreel(state) {
  const total = creelValue(state);
  state.coins += total;
  state.creel = [];
  return total;
}

export function logProgress(state) {
  const found = SPECIES.filter((s) => state.log[s.id]?.count > 0).length;
  return { found, total: SPECIES.length };
}
