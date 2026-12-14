// Screenshot staging: ?shot=cover|bite|log|shop builds a real game state
// through the same rules, so the renders show the game as it truly plays.

import { SPECIES, SPOTS, WEATHERS, RODS, LINES } from './config.js';
import { recordCatch } from './state.js';

function species(id) { return SPECIES.find((s) => s.id === id); }

function stockCreel(state) {
  const haul = [
    ['sunperch', 0.62], ['dace', 0.31], ['koi', 1.48], ['trout', 0.94],
    ['sunperch', 0.44], ['pike', 2.31], ['mudcat', 1.72], ['moonfin', 0.88],
  ];
  for (const [id, kg] of haul) recordCatch(state, species(id), kg);
  state.log.dace = { count: 14, bestKg: 0.41, trophies: 1 };
  state.log.minnow = { count: 6, bestKg: 0.14, trophies: 0 };
  state.log.sunperch = { count: 11, bestKg: 0.83, trophies: 1 };
  state.log.trout = { count: 4, bestKg: 1.32, trophies: 0 };
  state.log.koi = { count: 3, bestKg: 2.21, trophies: 1 };
  state.log.pike = { count: 4, bestKg: 3.74, trophies: 1 };
  state.log.mudcat = { count: 5, bestKg: 2.64, trophies: 0 };
  state.log.thornback = { count: 2, bestKg: 1.57, trophies: 0 };
  state.log.eel = { count: 2, bestKg: 0.94, trophies: 1 };
  state.log.moonfin = { count: 2, bestKg: 1.34, trophies: 0 };
  state.log.lantern = { count: 1, bestKg: 1.12, trophies: 0 };
  state.totalCaught = 58;
  state.trophies = 5;
  state.bestStreak = 6;
}

export function stageShot(name, state, fishing, particles) {
  if (!name) return false;
  state.coins = 186;
  if (name === 'cover') {
    // Dusk at the Lantern Pier, mid-frenzy: the Old King Carp himself
    // leaping on a screaming line, streak alive, order one fish short.
    state.day = 3;
    state.hour = 18.3;
    state.spot = SPOTS[2];
    state.luckySpot = SPOTS[2];
    state.bait = 'glow';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 5, spoon: 1 };
    state.rod = RODS[1];
    state.line = LINES[1];
    state.ownedRods = ['bamboo', 'carbon'];
    state.ownedLines = ['cotton', 'braided'];
    stockCreel(state);
    state.streak = 5;
    state.frenzyLeft = 32;
    state.order = { species: species('moonfin'), count: 2, bonus: 64, got: 1 };
    fishing.mode = 'fighting';
    fishing.hooked = {
      species: species('kingcarp'), kg: 6.9, dist: 498, depth: 0.3, perfect: true,
      tension: 97, overTime: 0, stamina: 0.58, stage: 'surge', stageTimer: 0.9,
      tail: 2.2, angle: -0.5, mouth: 1, x: 770, y: 226, leapT: 0.44,
      reeling: true, surgePower: 1.5,
    };
    fishing.jumpers = [
      { species: species('sunperch'), kg: 0.7, x: 1010, t: 0.38, dir: -1, height: 74 },
      { species: species('koi'), kg: 1.5, x: 520, t: 0.62, dir: 1, height: 58 },
      { species: species('dace'), kg: 0.35, x: 1140, t: 0.2, dir: -1, height: 52 },
    ];
    particles.splash(770, 302, 60, 1.9);
    particles.splash(1010, 302, 18, 1.1);
    particles.splash(552, 302, 14, 0.9);
    particles.ripple(770, 302, 1.9);
    particles.sparkle(770, 210, 24, '#ffd76a');
    return true;
  }
  if (name === 'bite') {
    // Rainy dawn in the shallows: bobber plunged, a trophy Ember Koi
    // on the bait, the gold strike ring still open.
    state.day = 2;
    state.hour = 6.7;
    state.weather = WEATHERS[2];
    state.spot = SPOTS[0];
    state.luckySpot = SPOTS[0];
    state.bait = 'shrimp';
    state.baitCounts = { worm: 9, shrimp: 6, glow: 0, spoon: 0 };
    recordCatch(state, species('sunperch'), 0.58);
    recordCatch(state, species('dace'), 0.27);
    recordCatch(state, species('sunperch'), 0.41);
    state.streak = 3;
    state.bestStreak = 3;
    state.order = { species: species('sunperch'), count: 3, bonus: 38, got: 2 };
    fishing.mode = 'bite';
    fishing.castFraction = 0.62;
    fishing.bobber = { x: 862, y: 315, targetX: 862, t: 1, dur: 1, fromX: 300, fromY: 152, arc: 160 };
    fishing.biter = {
      species: species('koi'), kg: 2.14, x: 798, y: 352, stage: 'bite',
      timer: 0, nibblesLeft: 0, tail: 1.4, angle: -0.38, mouth: 1,
    };
    fishing.biteTimer = 0.58;
    fishing.biteWindowTotal = 0.8;
    fishing.jumpers = [
      { species: species('sunperch'), kg: 0.66, x: 1052, t: 0.45, dir: -1, height: 66 },
      { species: species('dace'), kg: 0.3, x: 470, t: 0.3, dir: 1, height: 48 },
    ];
    particles.splash(862, 302, 30, 1.3);
    particles.ripple(862, 302, 1.5);
    particles.sparkle(862, 286, 8, '#ffd76a');
    return true;
  }
  if (name === 'log') {
    state.day = 3;
    state.hour = 20.05;
    state.spot = SPOTS[2];
    state.luckySpot = SPOTS[2];
    state.bait = 'glow';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 5, spoon: 1 };
    stockCreel(state);
    state.streak = 0;
    state.order = { species: species('pike'), count: 2, bonus: 95, got: 1 };
    state.panel = 'log';
    return true;
  }
  if (name === 'shop') {
    state.day = 3;
    state.hour = 17.9;
    state.spot = SPOTS[3];
    state.bait = 'shrimp';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 5, spoon: 1 };
    state.coins = 342;
    state.rod = RODS[1];
    state.line = LINES[1];
    state.ownedRods = ['bamboo', 'carbon'];
    state.ownedLines = ['cotton', 'braided'];
    stockCreel(state);
    state.streak = 0;
    state.order = { species: species('pike'), count: 2, bonus: 95, got: 1 };
    state.panel = 'shop';
    state.shopTab = 'bait';
    return true;
  }
  if (name === 'catch') {
    // Night at the Sunken Wreck, Lucky Lantern water: the trophy
    // Lanternfish just landed — card up, order filled, streak alive.
    state.day = 3;
    state.hour = 20.4;
    state.spot = SPOTS[3];
    state.luckySpot = SPOTS[3];
    state.bait = 'glow';
    state.baitCounts = { worm: 8, shrimp: 4, glow: 4, spoon: 1 };
    state.rod = RODS[1];
    state.line = LINES[1];
    state.ownedRods = ['bamboo', 'carbon'];
    state.ownedLines = ['cotton', 'braided'];
    stockCreel(state);
    state.streak = 7;
    state.bestStreak = 7;
    state.order = { species: species('lantern'), count: 1, bonus: 95, got: 1 };
    state.orderDone = true;
    state.shotCatchCard = {
      species: species('lantern'), kg: 1.31, value: 168, isNew: false,
      isBest: true, orderPaid: 95, trophy: true, streak: 7, streakBonus: 42, age: 0.5,
    };
    fishing.jumpers = [
      { species: species('moonfin'), kg: 1.2, x: 980, t: 0.42, dir: -1, height: 70 },
      { species: species('eel'), kg: 0.8, x: 520, t: 0.6, dir: 1, height: 54 },
    ];
    particles.splash(300, 302, 36, 1.4);
    particles.ripple(300, 302, 1.6);
    particles.sparkle(300, 230, 22, '#ffd76a');
    fishing.floatText('TROPHY!', 300, 180, '#ffd76a', 40);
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
