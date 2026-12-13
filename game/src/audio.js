// All sound is synthesised with WebAudio — no audio files ship with the game.

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.25, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startAmbience() {
  if (ambienceOn || !ctx) return;
  ambienceOn = true;
  // Soft water: looped filtered noise with a slow swell.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  castCharge() { tone(220, 0.25, { type: 'triangle', gain: 0.05, slideTo: 330 }); },
  cast() { noiseBurst(0.35, { gain: 0.16, freq: 1600, slideTo: 500 }); },
  plip() { tone(720, 0.14, { gain: 0.16, slideTo: 260 }); noiseBurst(0.12, { gain: 0.1, freq: 1100 }); },
  nibble() { tone(540, 0.09, { gain: 0.1, slideTo: 340 }); },
  bite() {
    noiseBurst(0.3, { gain: 0.34, freq: 800, slideTo: 300 });
    tone(880, 0.16, { type: 'triangle', gain: 0.18, slideTo: 1320 });
    tone(1320, 0.2, { type: 'triangle', gain: 0.14, delay: 0.07 });
  },
  hook() { noiseBurst(0.22, { gain: 0.3, freq: 1000, slideTo: 350 }); tone(300, 0.18, { type: 'triangle', gain: 0.16, slideTo: 520 }); },
  reelClick() { noiseBurst(0.03, { gain: 0.07, freq: 2400, q: 4 }); },
  surge() { noiseBurst(0.4, { gain: 0.22, freq: 600, slideTo: 1100 }); },
  jump() { noiseBurst(0.28, { gain: 0.26, freq: 700, slideTo: 1600 }); },
  snap() { tone(1400, 0.12, { type: 'square', gain: 0.12, slideTo: 180 }); noiseBurst(0.2, { gain: 0.2, freq: 2000 }); },
  escape() { tone(420, 0.4, { type: 'triangle', gain: 0.14, slideTo: 170 }); },
  land() { noiseBurst(0.45, { gain: 0.36, freq: 650, slideTo: 240 }); },
  catchChime(rarity) {
    const base = [523, 587, 659, 784, 880, 1047];
    const notes = 2 + rarity;
    for (let i = 0; i < notes; i++) {
      tone(base[Math.min(i, base.length - 1)], 0.5, { type: 'triangle', gain: 0.16, delay: i * 0.09 });
    }
  },
  coin() { tone(1568, 0.12, { type: 'square', gain: 0.06 }); tone(2093, 0.22, { type: 'square', gain: 0.06, delay: 0.06 }); },
  buy() { sfx.coin(); tone(784, 0.2, { type: 'triangle', gain: 0.12, delay: 0.05 }); },
  denied() { tone(196, 0.22, { type: 'triangle', gain: 0.14 }); tone(185, 0.3, { type: 'triangle', gain: 0.14, delay: 0.14 }); },
  ui() { tone(660, 0.07, { type: 'triangle', gain: 0.08 }); },
  bird() {
    const f = 2100 + Math.random() * 700;
    tone(f, 0.09, { gain: 0.035, slideTo: f * 1.25 });
    tone(f * 1.1, 0.08, { gain: 0.03, slideTo: f * 0.9, delay: 0.12 });
  },
  frog() { tone(150, 0.16, { type: 'triangle', gain: 0.07, slideTo: 110 }); },
  frenzy() {
    // A rising arpeggio over churning water: the lake just woke up.
    noiseBurst(0.9, { gain: 0.22, freq: 700, slideTo: 1800 });
    for (let i = 0; i < 6; i++) {
      tone(392 * Math.pow(1.335, i), 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.09 });
    }
    tone(1568, 0.6, { type: 'triangle', gain: 0.14, delay: 0.58 });
  },
};
