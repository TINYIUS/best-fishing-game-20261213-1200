// Lantern Tide — static data: species, spots, gear, baits, weather.
// Every name, fish and price here is original to this game.

export const VIEW = { w: 1280, h: 720, surfaceY: 302, dockX: 196 };

export const PHASES = [
  { id: 'dawn', from: 6, label: 'Dawn' },
  { id: 'morning', from: 8.5, label: 'Morning' },
  { id: 'noon', from: 11.5, label: 'Midday' },
  { id: 'afternoon', from: 14.5, label: 'Afternoon' },
  { id: 'dusk', from: 17.5, label: 'Dusk' },
  { id: 'night', from: 19.5, label: 'Night' },
];

export function phaseAt(hour) {
  let p = PHASES[0];
  for (const ph of PHASES) if (hour >= ph.from) p = ph;
  return p;
}

// shape: round | perch | long | eel | cat | pike | deep
// pattern: plain | stripes | spots | bands | glow | koi
// surge: steady | runner | jumper | diver | thrasher
export const SPECIES = [
  { id: 'dace', name: 'Silver Dace', shape: 'perch', pattern: 'plain',
    body: '#b9cdd6', belly: '#eef6f8', fin: '#7fa3b3', accent: '#5d8496',
    minKg: 0.08, maxKg: 0.45, valueKg: 14, rarity: 1, strength: 0.55, surge: 'steady',
    spots: ['shallows', 'channel'], times: ['dawn', 'morning', 'noon', 'afternoon', 'dusk'],
    baits: { worm: 3, shrimp: 1 }, biteWindow: 0.85, blurb: 'Quick silver in the shallows.' },
  { id: 'minnow', name: 'Reed Minnow', shape: 'perch', pattern: 'stripes',
    body: '#8fae5a', belly: '#e6efc8', fin: '#5f7f3a', accent: '#47632a',
    minKg: 0.03, maxKg: 0.16, valueKg: 10, rarity: 1, strength: 0.35, surge: 'steady',
    spots: ['shallows'], times: ['dawn', 'morning', 'noon', 'afternoon', 'dusk'],
    baits: { worm: 4 }, biteWindow: 0.55, blurb: 'A bait thief. Hook fast or lose the worm.' },
  { id: 'sunperch', name: 'Sunperch', shape: 'round', pattern: 'bands',
    body: '#f0a13c', belly: '#ffe3ae', fin: '#d97b26', accent: '#b85a17',
    minKg: 0.2, maxKg: 0.9, valueKg: 22, rarity: 1, strength: 0.8, surge: 'jumper',
    spots: ['shallows', 'pier'], times: ['dawn', 'morning', 'afternoon', 'dusk'],
    baits: { worm: 3, shrimp: 2 }, biteWindow: 0.8, blurb: 'Wears the sunrise and jumps for it.' },
  { id: 'trout', name: 'Pearl Trout', shape: 'perch', pattern: 'spots',
    body: '#c9a7b8', belly: '#f7e8ee', fin: '#9a7186', accent: '#7c5468',
    minKg: 0.35, maxKg: 1.6, valueKg: 34, rarity: 2, strength: 1.05, surge: 'runner',
    spots: ['channel'], times: ['dawn', 'morning', 'dusk'],
    baits: { shrimp: 3, spoon: 2 }, biteWindow: 0.75, blurb: 'Pink as shell-light, runs like a rumour.' },
  { id: 'koi', name: 'Ember Koi', shape: 'round', pattern: 'koi',
    body: '#f4ede1', belly: '#fffaf0', fin: '#e8d9c4', accent: '#d94f30',
    minKg: 0.6, maxKg: 2.4, valueKg: 55, rarity: 3, strength: 1.15, surge: 'jumper',
    spots: ['shallows', 'pier'], times: ['dawn', 'dusk'],
    baits: { shrimp: 2, glow: 1 }, biteWindow: 0.8, blurb: 'A coal that learned to swim.' },
  { id: 'pike', name: 'Bramble Pike', shape: 'pike', pattern: 'spots',
    body: '#5d7a44', belly: '#d9e4bd', fin: '#42592e', accent: '#2f4420',
    minKg: 0.8, maxKg: 4.2, valueKg: 30, rarity: 2, strength: 1.5, surge: 'runner',
    spots: ['channel', 'shallows', 'wreck'], times: ['morning', 'noon', 'afternoon', 'dusk'],
    baits: { spoon: 4, shrimp: 1 }, biteWindow: 0.7, blurb: 'All teeth and bad intentions.' },
  { id: 'mudcat', name: 'Mudcat', shape: 'cat', pattern: 'plain',
    body: '#6e5a4a', belly: '#cbb59c', fin: '#4e3f33', accent: '#382b21',
    minKg: 0.7, maxKg: 3.8, valueKg: 26, rarity: 2, strength: 1.45, surge: 'diver',
    spots: ['channel', 'pier', 'wreck'], times: ['dusk', 'night', 'afternoon'],
    baits: { worm: 2, shrimp: 3 }, biteWindow: 0.9, blurb: 'Whiskers first, questions later.' },
  { id: 'thornback', name: 'Thornback', shape: 'deep', pattern: 'bands',
    body: '#7a6a8f', belly: '#d8cfe4', fin: '#574a6b', accent: '#3e3450',
    minKg: 0.5, maxKg: 2.2, valueKg: 38, rarity: 2, strength: 1.35, surge: 'thrasher',
    spots: ['channel', 'wreck'], times: ['noon', 'afternoon', 'dusk'],
    baits: { shrimp: 3, spoon: 1 }, biteWindow: 0.75, blurb: 'A pincushion with a grudge.' },
  { id: 'eel', name: 'Glass Eel', shape: 'eel', pattern: 'glow',
    body: '#a8d8d2', belly: '#e8f7f2', fin: '#6fae9f', accent: '#4d8a7c',
    minKg: 0.25, maxKg: 1.1, valueKg: 48, rarity: 3, strength: 1.0, surge: 'thrasher',
    spots: ['channel', 'pier', 'wreck'], times: ['night', 'dusk'],
    baits: { glow: 3, worm: 1 }, biteWindow: 0.65, blurb: 'You see the river through it.' },
  { id: 'moonfin', name: 'Moonfin', shape: 'deep', pattern: 'glow',
    body: '#8fb4dd', belly: '#e6f0fc', fin: '#5f86b8', accent: '#d9ecff',
    minKg: 0.4, maxKg: 1.8, valueKg: 52, rarity: 3, strength: 1.1, surge: 'jumper',
    spots: ['pier'], times: ['night', 'dusk'],
    baits: { glow: 4, shrimp: 1 }, biteWindow: 0.75, blurb: 'Its fins hold a little moonlight.' },
  { id: 'lantern', name: 'Lanternfish', shape: 'round', pattern: 'glow',
    body: '#3c4a6b', belly: '#8fa3c4', fin: '#2a3550', accent: '#ffd76a',
    minKg: 0.3, maxKg: 1.4, valueKg: 80, rarity: 4, strength: 1.2, surge: 'diver',
    spots: ['pier', 'wreck'], times: ['night'],
    baits: { glow: 4 }, biteWindow: 0.7, blurb: 'Carries its own light into the dark.' },
  { id: 'kingcarp', name: 'Old King Carp', shape: 'round', pattern: 'bands',
    body: '#d9a83c', belly: '#f7e3ae', fin: '#b07f22', accent: '#8a5f14',
    minKg: 3.5, maxKg: 9.5, valueKg: 90, rarity: 5, strength: 2.1, surge: 'runner',
    spots: ['shallows', 'channel', 'pier', 'wreck'], times: ['dawn', 'dusk'],
    baits: { shrimp: 1, glow: 1, spoon: 1 }, biteWindow: 0.85, minCast: 0.72,
    blurb: 'The lake keeps one crown. It is his.' },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', key: '1', depth: 0.45,
    note: 'Warm, weedy, generous at dawn and dusk.' },
  { id: 'channel', name: 'Deep Channel', key: '2', depth: 0.85,
    note: 'Cold green water. Bigger fish, harder fights.' },
  { id: 'pier', name: 'Lantern Pier', key: '3', depth: 0.65,
    note: 'Quiet by day. After dark, the lights come on.' },
  { id: 'wreck', name: 'Sunken Wreck', key: '4', depth: 0.95,
    note: 'An old hull on the lake bed. Heavy fish shelter in the ribs.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 2, consumable: true,
    note: 'Honest bait for honest fish.' },
  { id: 'shrimp', name: 'River Shrimp', price: 6, consumable: true,
    note: 'Tempts trout, koi and other fine mouths.' },
  { id: 'glow', name: 'Glow Grub', price: 9, consumable: true,
    note: 'Shines after dark. Night fish cannot resist.' },
  { id: 'spoon', name: 'Golden Spoon', price: 60, consumable: false,
    note: 'A lure, kept forever. Pike chase the flash.' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, cast: 1.0, reel: 1.0,
    note: 'Bends like it means it.' },
  { id: 'carbon', name: 'Carbon Rod', price: 120, cast: 1.18, reel: 1.22,
    note: 'Longer casts, quicker winding.' },
  { id: 'master', name: 'Master Rod', price: 340, cast: 1.34, reel: 1.45,
    note: 'The far water is yours.' },
];

export const LINES = [
  { id: 'cotton', name: 'Cotton Line', price: 0, cap: 100, forgive: 1.0,
    note: 'Snaps if you bully it.' },
  { id: 'braided', name: 'Braided Line', price: 90, cap: 118, forgive: 1.35,
    note: 'Holds through a surge.' },
  { id: 'silksteel', name: 'Silksteel Line', price: 260, cap: 140, forgive: 1.8,
    note: 'For kings and other heavy weather.' },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0, note: 'Glass water.' },
  { id: 'breeze', name: 'Breeze', bite: 1.15, note: 'A ripple to hide the line.' },
  { id: 'rain', name: 'Soft Rain', bite: 1.35, note: 'Fish rise to the drumming.' },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Very rare', 'Legendary'];
export const DAY_START = 6;
export const DAY_END = 22;
