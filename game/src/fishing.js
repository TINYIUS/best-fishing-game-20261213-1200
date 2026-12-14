// The fishing itself: charge and cast, read the nibble, hook the bite,
// then play the fish against line tension until it lands or leaves.

import { VIEW, SPECIES, phaseAt } from './config.js';
import { drawFish, fishLengthPx } from './fish-art.js';
import { hasBait, useBait, advanceClock } from './state.js';

const SURF = VIEW.surfaceY;
const DOCK_EDGE = 272;

export class Fishing {
  constructor(state, particles, onEvent) {
    this.state = state;
    this.particles = particles;
    this.onEvent = onEvent;
    this.mode = 'idle';
    this.power = 0;
    this.powerDir = 1;
    this.bobber = null;      // {x, y, vx, vy, targetX, t, dur, fromX, fromY}
    this.castFraction = 0;
    this.biter = null;       // {species, kg, x, y, stage, timer, nibblesLeft, angle, tail}
    this.hooked = null;      // fight state
    this.waitTimer = 0;
    this.biteTimer = 0;
    this.ambient = [];
    this.seedAmbient();
    this.landing = null;     // fish flying to the creel
    this.message = null;     // {text, x, y, until}
    this.floaters = [];      // rising judgement text: PERFECT HOOK, TROPHY…
    this.jumpers = [];       // ambient fish breaking the surface
    this.jumperTimer = 2.5;
  }

  floatText(text, x, y, colour = '#ffd76a', size = 30) {
    this.floaters.push({ text, x, y, colour, size, life: 0, max: 1.5 });
  }

  get frenzy() { return this.state.frenzyLeft > 0; }

  seedAmbient() {
    const rng = this.state.rng;
    this.ambient = [];
    for (let i = 0; i < 11; i++) {
      this.ambient.push({
        species: rng.pick(SPECIES.slice(0, 10)),
        x: rng.range(300, 1240),
        depth: rng.range(0.12, 0.85),
        dir: rng.chance(0.5) ? 1 : -1,
        speed: rng.range(16, 44),
        tail: rng.range(0, 6),
        kg: rng.range(0.15, 1.5),
        wobble: rng.range(0, 6),
      });
    }
    // One old shadow cruises the deep water, gold-flecked and unhurried.
    this.ambient.push({
      species: SPECIES[SPECIES.length - 1],
      x: rng.range(700, 1100), depth: 0.78, dir: -1,
      speed: 11, tail: 0, kg: 6.4, wobble: 2, shadow: true,
    });
  }

  view() {
    let rodAngle = -0.74, rodBend = 0.04, lean = 0, reeling = false;
    if (this.mode === 'charging') {
      rodAngle = -0.74 - (this.power / 100) * 0.5;
      rodBend = 0.1 + (this.power / 100) * 0.35;
      lean = -0.4;
    } else if (this.mode === 'casting') {
      rodAngle = -0.38; rodBend = 0.12; lean = 0.5;
    } else if (this.mode === 'waiting' || this.mode === 'bite') {
      rodAngle = -0.58; rodBend = 0.1; lean = 0.15;
    } else if (this.mode === 'fighting' && this.hooked) {
      const load = this.hooked.tension / this.state.line.cap;
      rodAngle = -0.52 - load * 0.22;
      rodBend = 0.18 + load * 0.85;
      lean = 0.3 + load * 0.7;
      reeling = this.hooked.reeling;
    }
    return { rodAngle, rodBend, lean, reeling };
  }

  busy() { return this.mode !== 'idle'; }

  update(dt, input, now) {
    this.updateAmbient(dt, now);
    if (this.landing) this.updateLanding(dt);
    switch (this.mode) {
      case 'idle': this.updateIdle(input); break;
      case 'charging': this.updateCharging(dt, input); break;
      case 'casting': this.updateCasting(dt); break;
      case 'waiting': this.updateWaiting(dt, input, now); break;
      case 'bite': this.updateBite(dt, input); break;
      case 'fighting': this.updateFight(dt, input, now); break;
    }
  }

  updateIdle(input) {
    if (input.pressed) {
      if (!hasBait(this.state)) {
        this.onEvent('noBait');
        return;
      }
      this.mode = 'charging';
      this.power = 0;
      this.powerDir = 1;
      this.onEvent('chargeStart');
    }
  }

  updateCharging(dt, input) {
    this.power += this.powerDir * 92 * dt;
    if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
    if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    if (!input.held) this.releaseCast();
  }

  releaseCast() {
    const s = this.state;
    this.castFraction = this.power / 100;
    const reach = 330 + this.castFraction * 640 * s.rod.cast;
    const targetX = Math.min(1215, DOCK_EDGE + reach);
    this.bobber = {
      x: 300, y: SURF - 150, fromX: 300, fromY: SURF - 150,
      targetX, t: 0, dur: 0.62 + this.castFraction * 0.45,
      arc: 90 + this.castFraction * 190,
    };
    this.mode = 'casting';
    this.quietCount = 0; // consecutive empty-water waits this cast
    advanceClock(s, 0.32); // a cast costs about twenty minutes of daylight
    this.onEvent('cast', { power: this.power });
  }

  updateCasting(dt) {
    const b = this.bobber;
    b.t += dt / b.dur;
    if (b.t >= 1) {
      b.x = b.targetX; b.y = SURF;
      this.particles.splash(b.x, SURF, 14, 0.8);
      this.onEvent('plip');
      this.mode = 'waiting';
      this.scheduleBiter();
      return;
    }
    b.x = b.fromX + (b.targetX - b.fromX) * b.t;
    b.y = b.fromY + (SURF - b.fromY) * b.t - Math.sin(b.t * Math.PI) * b.arc;
  }

  // Who is down there, given spot, hour, bait and how far the cast went?
  chooseSpecies() {
    const s = this.state;
    const phase = phaseAt(s.hour).id;
    const pairs = [];
    for (const sp of SPECIES) {
      if (!sp.spots.includes(s.spot.id)) continue;
      if (!sp.times.includes(phase)) continue;
      const baitW = sp.baits[s.bait] || 0;
      if (!baitW) continue;
      if (sp.minCast && this.castFraction < sp.minCast) continue;
      let w = baitW * (6 - sp.rarity) * (6 - sp.rarity);
      if (this.castFraction > 0.66 && sp.maxKg > 1.5) w *= 1.7; // far water, bigger fish
      if (this.castFraction < 0.3 && sp.maxKg > 2) w *= 0.35;
      if (this.frenzy && sp.rarity >= 3) w *= 2.6; // the big ones come up to feed
      if (s.spot.id === 'wreck' && sp.maxKg > 2) w *= 1.5; // heavy fish shelter in the hull
      if (s.luckySpot && s.spot.id === s.luckySpot.id && sp.rarity >= 3) w *= 2.3; // Lucky Lantern water
      pairs.push([sp, w]);
    }
    if (!pairs.length) return null;
    return s.rng.weighted(pairs);
  }

  scheduleBiter() {
    const s = this.state;
    const activity = s.weather.bite * (this.frenzy ? 2.4 : 1);
    this.waitTimer = s.rng.range(1.6, 4.6) / activity;
    this.biter = null;
  }

  spawnBiter() {
    const s = this.state;
    const species = this.chooseSpecies();
    if (!species) {
      // Nothing here wants this bait at this hour: a telling quiet, then reel in.
      this.quietCount = (this.quietCount || 0) + 1;
      if (this.quietCount >= 2) {
        this.onEvent('quiet');
        this.resetToIdle(0.18);
      } else {
        this.waitTimer = 2.6;
      }
      return;    }
    const roll = Math.pow(s.rng.next(), this.frenzy ? 0.95 : 1.55);
    const kg = species.minKg + (species.maxKg - species.minKg) * roll;
    const fromRight = s.rng.chance(0.75);
    this.biter = {
      species, kg,
      x: this.bobber.x + (fromRight ? s.rng.range(190, 330) : -s.rng.range(150, 240)),
      y: SURF + 90 + s.spot.depth * 150 + s.rng.range(-30, 60),
      stage: 'approach', timer: 0,
      nibblesLeft: species.id === 'minnow' ? s.rng.int(0, 1) : s.rng.int(1, 3),
      tail: s.rng.range(0, 6), angle: 0, mouth: 0,
    };
  }

  updateWaiting(dt, input, now) {
    const b = this.bobber;
    b.y = SURF + Math.sin(now * 2.1) * 2.2;
    if (input.pressed) {
      // Struck too soon: whatever was coming, it is gone now.
      if (this.biter) {
        this.particles.splash(b.x, SURF, 10, 0.7);
        this.onEvent('scared', { species: this.biter.species });
      } else {
        this.onEvent('reelIn');
      }
      this.resetToIdle(0.18);
      return;
    }
    if (!this.biter) {
      this.waitTimer -= dt;
      if (this.waitTimer <= 0) this.spawnBiter();
      return;
    }
    const f = this.biter;
    f.tail += dt * 7;
    const baitX = b.x, baitY = SURF + 26;
    if (f.stage === 'approach') {
      const dx = baitX - f.x, dy = baitY + 34 - f.y;
      const dist = Math.hypot(dx, dy);
      const speed = 88 + f.species.strength * 26;
      if (dist < 46) {
        f.stage = 'circle';
        f.timer = this.state.rng.range(0.7, 1.6);
      } else {
        f.x += (dx / dist) * speed * dt;
        f.y += (dy / dist) * speed * dt;
        f.angle = Math.atan2(dy, dx);
      }
    } else if (f.stage === 'circle') {
      const a = now * 1.5 + f.tail * 0.1;
      const tx = baitX + Math.cos(a) * 52, ty = baitY + 40 + Math.sin(a) * 16;
      f.x += (tx - f.x) * Math.min(1, dt * 3.2);
      f.y += (ty - f.y) * Math.min(1, dt * 3.2);
      f.angle = Math.atan2(baitY - f.y, baitX - f.x);
      f.timer -= dt;
      if (f.timer <= 0) {
        if (f.nibblesLeft > 0) {
          f.stage = 'nibble';
          f.timer = 0.42;
          f.nibblesLeft -= 1;
          this.onEvent('nibble');
          this.particles.ripple(b.x, SURF, 0.55);
        } else {
          this.startBite();
        }
      }
    } else if (f.stage === 'nibble') {
      f.mouth = Math.sin((0.42 - f.timer) / 0.42 * Math.PI);
      f.x += (baitX - f.x) * Math.min(1, dt * 6);
      f.y += (baitY + 16 - f.y) * Math.min(1, dt * 6);
      b.y = SURF + 7 * f.mouth;
      f.timer -= dt;
      if (f.timer <= 0) {
        f.mouth = 0;
        f.stage = 'circle';
        f.timer = this.state.rng.range(0.55, 1.25);
      }
    }
  }

  startBite() {
    this.mode = 'bite';
    this.biteTimer = this.biter.species.biteWindow;
    this.biteWindowTotal = this.biteTimer;
    this.bobber.y = SURF + 13;
    this.particles.splash(this.bobber.x, SURF, 18, 1);
    this.onEvent('bite', { species: this.biter.species });
  }

  updateBite(dt, input) {
    const f = this.biter;
    f.tail += dt * 11;
    f.mouth = 1;
    f.x += (this.bobber.x - f.x) * Math.min(1, dt * 8);
    f.y += (SURF + 30 - f.y) * Math.min(1, dt * 8);
    this.bobber.y = SURF + 13 + Math.sin(f.tail * 2) * 2;
    if (input.pressed) {
      // Striking in the first slice of the window sets the hook deep:
      // the fish starts the fight already winded.
      const perfect = this.biteTimer > (this.biteWindowTotal || 1) * 0.62;
      this.hookFish(perfect);
      return;
    }
    this.biteTimer -= dt;
    if (this.biteTimer <= 0) {
      const stolen = this.state.rng.chance(0.72);
      if (stolen) useBait(this.state);
      this.onEvent('missed', { species: f.species, stolen });
      this.particles.splash(this.bobber.x, SURF, 8, 0.6);
      this.resetToIdle(0.18);
    }
  }

  hookFish(perfect = false) {
    const f = this.biter;
    useBait(this.state);
    this.hooked = {
      species: f.species, kg: f.kg, perfect,
      dist: Math.max(120, this.bobber.x - DOCK_EDGE),
      depth: 0.35 + this.state.spot.depth * 0.4,
      tension: 26, overTime: 0,
      stamina: (0.55 + f.kg * 0.32) * (perfect ? 0.62 : 1),
      stage: 'calm', stageTimer: this.state.rng.range(0.8, 1.6),
      tail: f.tail, angle: Math.PI, mouth: 1,
      x: f.x, y: f.y, leapT: -1, reeling: false,
      surgePower: 0,
    };
    this.biter = null;
    this.mode = 'fighting';
    this.particles.splash(this.bobber.x, SURF, perfect ? 36 : 22, perfect ? 1.5 : 1.15);
    if (perfect) {
      this.floatText('PERFECT HOOK!', this.bobber.x, SURF - 96, '#ffd76a', 34);
      this.particles.sparkle(this.bobber.x, SURF - 30, 18, '#ffd76a');
    }
    this.onEvent('hooked', { species: f.species, kg: f.kg, perfect });
  }

  updateFight(dt, input, now) {
    const s = this.state;
    const h = this.hooked;
    const sp = h.species;
    h.reeling = input.held;
    h.tail += dt * (h.stage === 'surge' ? 13 : 8);
    h.stageTimer -= dt;

    // Behaviour cycle: calm -> telegraph (it shakes) -> surge -> calm.
    if (h.stageTimer <= 0) {
      if (h.stage === 'calm') {
        h.stage = 'telegraph';
        h.stageTimer = 0.55;
        this.onEvent('telegraph', { species: sp });
      } else if (h.stage === 'telegraph') {
        h.stage = 'surge';
        const tired = Math.max(0.35, Math.min(1, h.stamina));
        h.stageTimer = (0.9 + sp.strength * 0.45) * tired * s.rng.range(0.85, 1.2);
        h.surgePower = sp.strength * tired;
        if (sp.surge === 'jumper' && s.rng.chance(0.72)) {
          h.leapT = 0;
          this.onEvent('jump', { species: sp });
          this.particles.splash(h.x, SURF, 20, 1.1);
        } else {
          this.onEvent('surge', { species: sp });
        }
      } else {
        h.stage = 'calm';
        h.stageTimer = s.rng.range(1.1, 2.2) / (0.6 + sp.strength * 0.4);
        h.surgePower = 0;
      }
    }

    const surging = h.stage === 'surge';
    if (h.reeling) {
      const gain = (118 * s.rod.reel) / (0.75 + sp.strength * 0.42 + (surging ? h.surgePower * 0.85 : 0));
      h.dist -= gain * dt;
      // Winding against a surge is how lines snap: tension climbs fastest then.
      h.tension += (20 + sp.strength * 16 + (surging ? h.surgePower * 42 : 0)) * dt / s.line.forgive;
      h.stamina -= dt * (surging ? 0.045 : 0.11) * (0.7 + sp.strength * 0.3);
      if (Math.random() < dt * 9) this.onEvent('reelClick');
    } else {
      h.tension -= 46 * dt;
      // Giving line lets a surging fish run; calm fish barely drift.
      h.dist += (surging ? 74 * h.surgePower + 18 : 7) * dt;
      h.stamina -= dt * 0.012;
    }
    h.tension = Math.max(0, h.tension);
    h.stamina = Math.max(0.12, h.stamina);

    if (h.tension >= s.line.cap) {
      h.overTime += dt;
      if (h.overTime > 0.55) {
        this.onEvent('snap', { species: sp });
        this.particles.splash(h.x, SURF, 16, 0.9);
        this.hooked = null;
        this.resetToIdle(0.18);
        return;
      }
    } else {
      h.overTime = Math.max(0, h.overTime - dt * 2);
    }

    if (h.dist > 985) {
      this.onEvent('escaped', { species: sp });
      this.hooked = null;
      this.resetToIdle(0.18);
      return;
    }
    if (h.dist < 48) {
      this.landFish(now);
      return;
    }

    // Position: distance from the dock, depth by mood, leap arc if jumping.
    h.x = DOCK_EDGE + h.dist;
    const targetDepth = sp.surge === 'diver' && surging ? 0.82
      : surging ? 0.3 : 0.42 + s.spot.depth * 0.3;
    h.depth += (targetDepth - h.depth) * Math.min(1, dt * 1.6);
    const swimY = SURF + 44 + h.depth * (VIEW.h - SURF - 130) + Math.sin(now * 2.4 + h.tail * 0.2) * 9;
    if (h.leapT >= 0) {
      h.leapT += dt / 0.78;
      if (h.leapT >= 1) {
        h.leapT = -1;
        this.particles.splash(h.x, SURF, 24, 1.25);
        h.y = swimY;
      } else {
        const lt = h.leapT;
        h.y = SURF - Math.sin(lt * Math.PI) * (86 + sp.strength * 26);
        h.angle = Math.cos(lt * Math.PI) * -0.85 - 0.15;
        // A sheet of spray trails the leap.
        if (Math.random() < dt * 42) this.particles.splash(h.x, SURF, 3, 0.75);
        if (Math.random() < dt * 16) this.particles.sparkle(h.x, h.y + 16, 2, '#cfeaff');
      }
    } else {
      h.y = swimY;
      const shake = h.stage === 'telegraph' ? Math.sin(now * 46) * 0.14 : 0;
      h.angle = Math.PI + Math.sin(now * 1.8) * 0.1 + shake;
      if (h.stage === 'telegraph' && Math.random() < dt * 6) {
        this.particles.bubbles(h.x, h.y - 14, 3);
      }
    }
    if (h.reeling && Math.random() < dt * 5) this.particles.bubbles(h.x, h.y, 2);
  }

  landFish(now) {
    const h = this.hooked;
    this.landing = {
      species: h.species, kg: h.kg, t: 0,
      fromX: h.x, fromY: Math.min(h.y, SURF + 30),
    };
    this.particles.splash(h.x, SURF, 30, 1.4);
    this.particles.sparkle(120, SURF - 60, 16);
    this.hooked = null;
    this.mode = 'idle';
    this.bobber = null;
    advanceClock(this.state, 0.38); // landing, unhooking, admiring: time well spent
    this.onEvent('landed', { species: h.species, kg: h.kg, now });
  }

  updateLanding(dt) {
    const l = this.landing;
    l.t += dt / 0.72;
    if (l.t >= 1) this.landing = null;
  }

  resetToIdle(clockHours) {
    this.mode = 'idle';
    this.bobber = null;
    this.biter = null;
    advanceClock(this.state, clockHours);
    this.onEvent('idle');
  }

  updateAmbient(dt, now) {
    const hurry = this.frenzy ? 2.1 : 1;
    for (const f of this.ambient) {
      f.tail += dt * 6 * hurry;
      f.x += f.dir * f.speed * hurry * dt;
      if (f.x > 1300) { f.x = -30; f.dir = 1; }
      if (f.x < -40) { f.x = 1310; f.dir = -1; }
      f.y = SURF + 60 + f.depth * (VIEW.h - SURF - 150) + Math.sin(now * 0.9 + f.wobble) * 13;
    }
    // Fish break the surface — often in a frenzy, now and then at dawn/dusk.
    this.jumperTimer -= dt;
    const phase = phaseAt(this.state.hour).id;
    const jumpy = this.frenzy || phase === 'dawn' || phase === 'dusk';
    if (this.jumperTimer <= 0) {
      this.jumperTimer = this.frenzy ? this.state.rng.range(0.5, 1.4) : this.state.rng.range(2.5, 6);
      if (jumpy) {
        const sp = this.state.rng.pick(SPECIES.slice(0, 9));
        this.jumpers.push({
          species: sp, kg: this.state.rng.range(0.3, 1.6),
          x: this.state.rng.range(420, 1180), t: 0,
          dir: this.state.rng.chance(0.5) ? 1 : -1,
          height: this.state.rng.range(46, 92),
        });
        this.particles.splash(this.jumpers[this.jumpers.length - 1].x, SURF, 12, 0.85);
      }
    }
    for (const j of this.jumpers) j.t += dt / 0.72;
    this.jumpers = this.jumpers.filter((j) => j.t < 1);
    for (const fl of this.floaters) { fl.life += dt; fl.y -= dt * 34; }
    this.floaters = this.floaters.filter((fl) => fl.life < fl.max);
  }

  // --- drawing -------------------------------------------------------------
  draw(ctx, pal, t, tip) {
    // Ambient fish, dimmer with depth and night — but present: the lake
    // should look inhabited at a glance.
    for (const f of this.ambient) {
      const alpha = (0.7 - f.depth * 0.26) * (1 - pal.night * 0.22);
      drawFish(ctx, f.species, f.x, f.y, Math.min(165, fishLengthPx(f.kg) * 0.88),
        f.dir > 0 ? 0 : Math.PI,
        { tailPhase: f.tail, alpha, flip: f.dir < 0, aura: f.shadow ? 'gold' : null });
    }

    // Ambient jumpers arcing out of the surface.
    for (const j of this.jumpers) {
      const x = j.x + j.dir * j.t * 64;
      const y = SURF - Math.sin(j.t * Math.PI) * j.height;
      const angle = Math.cos(j.t * Math.PI) * -0.8 * j.dir + (j.dir < 0 ? Math.PI : 0);
      drawFish(ctx, j.species, x, y, fishLengthPx(j.kg) * 0.92, angle,
        { tailPhase: t * 15, mouthOpen: 0.5, flip: j.dir < 0 });
    }

    // The approaching / nibbling fish.
    if (this.biter && (this.mode === 'waiting' || this.mode === 'bite')) {
      const f = this.biter;
      drawFish(ctx, f.species, f.x, f.y, fishLengthPx(f.kg) * 1.14, f.angle,
        { tailPhase: f.tail, mouthOpen: f.mouth, flip: Math.cos(f.angle) < 0,
          aura: f.species.rarity >= 4 ? 'gold' : null });
    }

    // The hooked fish.
    if (this.hooked) {
      const h = this.hooked;
      const thrash = h.stage === 'surge' ? Math.sin(t * 22) * 0.1 : 0;
      const trophy = h.kg >= h.species.maxKg * 0.85;
      drawFish(ctx, h.species, h.x, h.y, fishLengthPx(h.kg) * 1.16, h.angle + thrash,
        { tailPhase: h.tail, mouthOpen: 0.85, flip: Math.cos(h.angle) < 0,
          aura: trophy || h.species.rarity >= 4 ? 'gold' : null });
      if (h.stage === 'telegraph') this.drawMark(ctx, h.x, Math.min(h.y, SURF) - 58, '!', '#ffd76a', t);
    }

    // Landing arc into the creel.
    if (this.landing) {
      const l = this.landing;
      const x = l.fromX + (66 - l.fromX) * l.t;
      const y = l.fromY + (SURF - 46 - l.fromY) * l.t - Math.sin(l.t * Math.PI) * 150;
      drawFish(ctx, l.species, x, y, fishLengthPx(l.kg), -0.5 + l.t * 1.5,
        { tailPhase: t * 16, mouthOpen: 0.6 });
    }

    this.drawLineAndBobber(ctx, pal, t, tip);

    if (this.mode === 'waiting' && this.biter?.stage === 'nibble') {
      this.drawMark(ctx, this.bobber.x, SURF - 44, '…', '#ffffff', t);
    }
    if (this.mode === 'bite') {
      this.drawMark(ctx, this.bobber.x, SURF - 62, '!', '#ffdf6b', t, 1.5);
      // The strike window as a closing ring: gold while a perfect
      // hook is still on, red as the moment dies.
      const frac = Math.max(0, this.biteTimer / (this.biteWindowTotal || 1));
      ctx.save();
      ctx.strokeStyle = frac > 0.62 ? '#ffd76a' : frac > 0.3 ? '#ffb36b' : '#ff6a55';
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(this.bobber.x, SURF + 4, 16 + frac * 46, (16 + frac * 46) * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Rising judgement text.
    for (const fl of this.floaters) {
      const k = fl.life / fl.max;
      const pop = fl.life < 0.16 ? 0.7 + (fl.life / 0.16) * 0.45 : 1.15 - k * 0.15;
      ctx.save();
      ctx.translate(fl.x, fl.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
      ctx.font = `900 ${fl.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(24,36,48,0.88)';
      ctx.strokeText(fl.text, 0, 0);
      ctx.fillStyle = fl.colour;
      ctx.fillText(fl.text, 0, 0);
      ctx.restore();
    }
  }

  drawMark(ctx, x, y, text, colour, t, scale = 1) {
    const bounce = Math.abs(Math.sin(t * 7)) * 6;
    ctx.save();
    ctx.translate(x, y - bounce);
    ctx.scale(scale, scale);
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(24,36,48,0.85)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = colour;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  drawLineAndBobber(ctx, pal, t, tip) {
    const night = pal.night;
    ctx.strokeStyle = `rgba(240,248,255,${0.85 - night * 0.25})`;
    ctx.lineWidth = 1.7;

    if (this.mode === 'charging') {
      // Dotted preview of the cast arc.
      const reach = 330 + (this.power / 100) * 640 * this.state.rod.cast;
      const targetX = Math.min(1215, DOCK_EDGE + reach);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 1; i <= 14; i++) {
        const k = i / 15;
        const x = 300 + (targetX - 300) * k;
        const y = (SURF - 150) + 150 * k - Math.sin(k * Math.PI) * (90 + (this.power / 100) * 190);
        ctx.globalAlpha = 0.25 + k * 0.55;
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Landing ring.
      ctx.strokeStyle = 'rgba(255,225,150,0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(targetX, SURF + 3, 17 + Math.sin(t * 6) * 3, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Line from tip to the dangling bait.
      ctx.strokeStyle = 'rgba(240,248,255,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tip.tx, tip.ty);
      ctx.quadraticCurveTo(tip.tx + 26, tip.ty + 44, tip.tx + 8, tip.ty + 74);
      ctx.stroke();
      this.drawBobber(ctx, tip.tx + 8, tip.ty + 80, t);
      return;
    }

    let endX = null, endY = null;
    if (this.mode === 'casting' || this.mode === 'waiting' || this.mode === 'bite') {
      endX = this.bobber.x; endY = this.bobber.y;
    } else if (this.hooked) {
      endX = this.hooked.x - Math.cos(this.hooked.angle) * fishLengthPx(this.hooked.kg) * 0.42;
      endY = this.hooked.y;
    } else {
      // Idle: line hangs from the tip with the bobber swaying.
      const sway = Math.sin(t * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(tip.tx, tip.ty);
      ctx.quadraticCurveTo(tip.tx + 16 + sway, tip.ty + 52, tip.tx + 4 + sway, tip.ty + 88);
      ctx.stroke();
      this.drawBobber(ctx, tip.tx + 4 + sway, tip.ty + 94, t);
      return;
    }

    // The line, sagging when slack and straight when taut.
    const taut = this.hooked ? Math.min(1, this.hooked.tension / 70) : 0.25;
    const midX = (tip.tx + endX) / 2;
    const midY = (tip.ty + endY) / 2 + (1 - taut) * 46;
    if (this.hooked && this.hooked.tension > this.state.line.cap * 0.82) {
      ctx.strokeStyle = Math.sin(t * 30) > 0 ? '#ff8a7a' : '#ffd0c4';
      ctx.lineWidth = 2.2;
    }
    ctx.beginPath();
    ctx.moveTo(tip.tx, tip.ty);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();

    if (this.mode !== 'fighting') {
      this.drawBobber(ctx, endX, endY, t);
      // Bait glow beneath the bobber after dark.
      if (this.state.bait === 'glow' && this.mode === 'waiting') {
        const g = ctx.createRadialGradient(endX, SURF + 26, 2, endX, SURF + 26, 44);
        g.addColorStop(0, 'rgba(170,255,190,0.75)');
        g.addColorStop(1, 'rgba(170,255,190,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(endX, SURF + 26, 44, 0, Math.PI * 2); ctx.fill();
      }
      // Leader down to the hook.
      ctx.strokeStyle = 'rgba(240,248,255,0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(endX, endY + 6);
      ctx.lineTo(endX + Math.sin(t * 2.3) * 3, SURF + 26);
      ctx.stroke();
    }
  }

  drawBobber(ctx, x, y, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 2.6) * 0.14);
    ctx.fillStyle = '#e84c3d';
    ctx.beginPath(); ctx.arc(0, 0, 8.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdf6ec';
    ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,50,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -15); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, -16.5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
