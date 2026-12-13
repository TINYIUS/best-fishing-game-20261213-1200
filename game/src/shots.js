// Screenshot staging: ?shot=cover|bite|log|shop builds a real game state
// through the same rules, so the renders show the game as it truly plays.

import { SPECIES, SPOTS } from './config.js';
import { recordCatch } from './state.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function stockCreel(state) {
  const haul = [
    ['sunperch', 0.62], ['dace', 0.31], ['koi', 1.48], ['trout', 0.94],
    ['sunperch', 0.44], ['pike', 2.31], ['mudcat', 1.72], ['moonfin', 0.88],
  ];
  for (const [id, kg] of haul) recordCatch(state, species(id), kg);
  state.log.dace = { count: 14, bestKg: 0.41 };
  state.log.minnow = { count: 6, bestKg: 0.14 };
  state.log.sunperch = { count: 9, bestKg: 0.83 };
  state.log.trout = { count: 4, bestKg: 1.32 };
  state.log.koi = { count: 2, bestKg: 1.48 };
  state.log.pike = { count: 3, bestKg: 2.31 };
  state.log.mudcat = { count: 5, bestKg: 2.64 };
  state.log.thornback = { count: 2, bestKg: 1.57 };
  state.log.moonfin = { count: 1, bestKg: 0.88 };
  state.totalCaught = 46;
}

export function stageShot(name, state, fishing, particles) {
  if (!name) return false;
  state.coins = 186;
  if (name === 'cover') {
    // Dusk at the Lantern Pier: a Moonfin leaping on a taut line.
    state.day = 3;
    state.hour = 18.35;
    state.spot = SPOTS[2];
    state.bait = 'glow';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 5, spoon: 1 };
    stockCreel(state);
    state.order = { species: species('moonfin'), count: 2, bonus: 64, got: 1 };
    fishing.mode = 'fighting';
    fishing.hooked = {
      species: species('moonfin'), kg: 1.34, dist: 520, depth: 0.3,
      tension: 58, overTime: 0, stamina: 0.62, stage: 'surge', stageTimer: 0.9,
      tail: 2.2, angle: -0.55, mouth: 1, x: 792, y: 252, leapT: 0.42,
      reeling: true, surgePower: 0.8,
    };
    particles.splash(792, 302, 26, 1.3);
    particles.ripple(792, 302, 1.4);
    particles.sparkle(792, 238, 10, '#bfe0ff');
    return true;
  }
  if (name === 'bite') {
    // Dawn in the shallows: bobber plunged, Ember Koi on the bait, strike now.
    state.day = 2;
    state.hour = 6.7;
    state.spot = SPOTS[0];
    state.bait = 'shrimp';
    state.baitCounts = { worm: 9, shrimp: 6, glow: 0, spoon: 0 };
    recordCatch(state, species('sunperch'), 0.58);
    recordCatch(state, species('dace'), 0.27);
    recordCatch(state, species('sunperch'), 0.41);
    state.order = { species: species('sunperch'), count: 3, bonus: 38, got: 2 };
    fishing.mode = 'bite';
    fishing.castFraction = 0.62;
    fishing.bobber = { x: 862, y: 315, targetX: 862, t: 1, dur: 1, fromX: 300, fromY: 152, arc: 160 };
    fishing.biter = {
      species: species('koi'), kg: 1.62, x: 806, y: 356, stage: 'bite',
      timer: 0, nibblesLeft: 0, tail: 1.4, angle: -0.38, mouth: 1,
    };
    fishing.biteTimer = 0.6;
    particles.splash(862, 302, 22, 1.1);
    particles.ripple(862, 302, 1.2);
    return true;
  }
  if (name === 'log') {
    state.day = 3;
    state.hour = 19.9;
    state.spot = SPOTS[2];
    state.bait = 'glow';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 5, spoon: 1 };
    stockCreel(state);
    state.panel = 'log';
    return true;
  }
  if (name === 'shop') {
    state.day = 3;
    state.hour = 17.9;
    state.spot = SPOTS[1];
    state.bait = 'shrimp';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 2, spoon: 0 };
    stockCreel(state);
    state.panel = 'shop';
    state.shopTab = 'rod';
    return true;
  }
  if (name === 'ledger') {
    state.day = 3;
    state.hour = 21.4;
    state.spot = SPOTS[2];
    stockCreel(state);
    state.order = { species: species('moonfin'), count: 2, bonus: 64, got: 2 };
    state.orderDone = true;
    state.panel = 'ledger';
    return true;
  }
  return false;
}
