// Parametric fish portraits: each species is drawn from its shape, colours
// and pattern, so a Sunperch never looks like a Mudcat.

const SHAPES = {
  round: { depth: 0.52, tail: 0.30, snout: 0.16 },
  perch: { depth: 0.40, tail: 0.30, snout: 0.20 },
  deep: { depth: 0.62, tail: 0.28, snout: 0.14 },
  long: { depth: 0.26, tail: 0.26, snout: 0.24 },
  pike: { depth: 0.30, tail: 0.30, snout: 0.34 },
  cat: { depth: 0.42, tail: 0.34, snout: 0.22 },
  eel: { depth: 0.20, tail: 0.20, snout: 0.18 },
};

function bodyPath(ctx, L, D, snout) {
  // Nose at (+L/2, 0), tail base at (-L/2, 0). Built from two beziers.
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * (0.5 - snout), -D * 0.62, L * 0.05, -D * 0.58, -L * 0.28, -D * 0.30);
  ctx.bezierCurveTo(-L * 0.42, -D * 0.16, -L * 0.48, -D * 0.07, -L * 0.5, 0);
  ctx.bezierCurveTo(-L * 0.48, D * 0.07, -L * 0.42, D * 0.16, -L * 0.28, D * 0.30);
  ctx.bezierCurveTo(L * 0.05, D * 0.58, L * (0.5 - snout), D * 0.62, L * 0.5, 0);
  ctx.closePath();
}

function drawPattern(ctx, sp, L, D, silhouette) {
  if (silhouette || sp.pattern === 'plain') return;
  ctx.save();
  bodyPath(ctx, L, D, SHAPES[sp.shape].snout);
  ctx.clip();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = sp.accent;
  if (sp.pattern === 'bands') {
    for (let i = 0; i < 4; i++) {
      const x = L * (0.28 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, L * 0.045, D * 0.62, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'stripes') {
    ctx.fillRect(-L * 0.5, -D * 0.10, L, D * 0.16);
    ctx.globalAlpha = 0.3;
    ctx.fillRect(-L * 0.5, D * 0.14, L, D * 0.08);
  } else if (sp.pattern === 'spots') {
    const spots = [[0.3, -0.15], [0.12, 0.1], [-0.02, -0.2], [-0.16, 0.05], [-0.3, -0.1], [0.2, 0.22], [-0.08, 0.26]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(L * fx, D * fy, L * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'koi') {
    ctx.globalAlpha = 0.85;
    const patches = [[0.32, -0.18, 0.13], [0.05, 0.12, 0.16], [-0.22, -0.14, 0.12], [-0.38, 0.1, 0.09]];
    for (const [fx, fy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(L * fx, D * fy, L * r, D * r * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = sp.accent;
    for (let i = 0; i < 6; i++) {
      const x = L * (0.34 - i * 0.14);
      ctx.beginPath();
      ctx.arc(x, Math.sin(i * 1.7) * D * 0.12, Math.max(2, L * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Draws one fish centred at (x, y), head pointing +x before rotation.
export function drawFish(ctx, sp, x, y, length, angle = 0, opts = {}) {
  const { tailPhase = 0, silhouette = false, alpha = 1, mouthOpen = 0, flip = false, aura = null } = opts;
  const shape = SHAPES[sp.shape] || SHAPES.perch;
  const L = length;
  const D = L * shape.depth;
  const wag = Math.sin(tailPhase) * 0.16;
  const body = silhouette ? '#2e4454' : sp.body;
  const belly = silhouette ? '#2e4454' : sp.belly;
  const fin = silhouette ? '#24384a' : sp.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(1, -1);
  ctx.globalAlpha = alpha;

  if (!silhouette && sp.pattern === 'glow') {
    const glow = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(150,220,255,0.30)');
    glow.addColorStop(1, 'rgba(150,220,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Trophy and legendary fish carry a slow golden halo.
  if (!silhouette && aura === 'gold') {
    const halo = ctx.createRadialGradient(0, 0, L * 0.08, 0, 0, L * 0.95);
    halo.addColorStop(0, 'rgba(255,214,110,0.42)');
    halo.addColorStop(0.55, 'rgba(255,190,80,0.16)');
    halo.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,160,0.95)';
    for (let i = 0; i < 7; i++) {
      const a = tailPhase * 0.7 + i * 0.9;
      const sx = Math.cos(a) * L * 0.52, sy = Math.sin(a * 1.3) * D * 0.72;
      const r = Math.max(1.6, L * 0.016) * (0.7 + 0.5 * Math.abs(Math.sin(tailPhase * 2 + i * 2.1)));
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 2.2); ctx.lineTo(sx + r * 0.7, sy - r * 0.7);
      ctx.lineTo(sx + r * 2.2, sy); ctx.lineTo(sx + r * 0.7, sy + r * 0.7);
      ctx.lineTo(sx, sy + r * 2.2); ctx.lineTo(sx - r * 0.7, sy + r * 0.7);
      ctx.lineTo(sx - r * 2.2, sy); ctx.lineTo(sx - r * 0.7, sy - r * 0.7);
      ctx.closePath(); ctx.fill();
    }
  }

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-L * 0.48, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * shape.tail * 0.7, -D * 0.52, -L * shape.tail, -D * 0.58);
  ctx.quadraticCurveTo(-L * shape.tail * 0.72, 0, -L * shape.tail, D * 0.58);
  ctx.quadraticCurveTo(-L * shape.tail * 0.7, D * 0.52, 0, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(18,38,48,0.35)';
    ctx.lineWidth = Math.max(1, L * 0.009);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-L * shape.tail * 0.6, D * 0.2 * i, -L * shape.tail * 0.96, D * 0.27 * i);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, -D * 0.42);
  ctx.quadraticCurveTo(-L * 0.05, -D * (sp.shape === 'deep' ? 0.95 : 0.78), -L * 0.3, -D * 0.3);
  ctx.quadraticCurveTo(-L * 0.08, -D * 0.44, L * 0.16, -D * 0.42);
  ctx.fill();
  if (sp.id === 'thornback' && !silhouette) {
    ctx.strokeStyle = sp.accent; ctx.lineWidth = Math.max(1.5, L * 0.014);
    for (let i = 0; i < 5; i++) {
      const fx = 0.1 - i * 0.09;
      ctx.beginPath();
      ctx.moveTo(L * fx, -D * 0.55);
      ctx.lineTo(L * (fx - 0.03), -D * 0.92);
      ctx.stroke();
    }
  }

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -D * 0.6, 0, D * 0.6);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, L, D, shape.snout);
  ctx.fillStyle = grad;
  ctx.fill();
  drawPattern(ctx, sp, L, D, silhouette);

  // Scale sheen along the flank.
  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, L, D, shape.snout);
    ctx.clip();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(L * 0.02, -D * 0.24, L * 0.4, D * 0.2, -0.06, 0, Math.PI * 2);
    ctx.fill();
    // Warm rim light along the back, so the fish lifts off the water.
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = 'rgba(255,236,190,0.9)';
    ctx.lineWidth = Math.max(1.6, L * 0.016);
    ctx.beginPath();
    ctx.moveTo(L * 0.44, -D * 0.18);
    ctx.quadraticCurveTo(L * 0.1, -D * 0.58, -L * 0.42, -D * 0.14);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Overlapping scale arcs and a lateral line, so the flank reads
    // as a fish and not a balloon.
    ctx.globalAlpha = 0.20;
    ctx.strokeStyle = 'rgba(18,38,48,0.85)';
    ctx.lineWidth = Math.max(1, L * 0.008);
    const rows = 4, cols = 7, sr = L * 0.055;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = L * 0.3 - c * L * 0.105 - (r % 2) * sr * 0.6;
        const sy = -D * 0.3 + r * D * 0.2;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, Math.PI * 0.15, Math.PI * 0.95);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1.2, L * 0.011);
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -D * 0.04);
    ctx.quadraticCurveTo(0, D * 0.06, -L * 0.46, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Pectoral fin.
  ctx.save();
  ctx.translate(L * 0.18, D * 0.18);
  ctx.rotate(0.7 + Math.sin(tailPhase * 1.3) * 0.25);
  ctx.fillStyle = fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.ellipse(-L * 0.07, 0, L * 0.11, D * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve.
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(20,40,50,0.35)';
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, D * 0.34, -1.15, 1.15);
    ctx.stroke();
  }

  // Mouth (opens when it bites or gasps on the card).
  ctx.strokeStyle = silhouette ? '#16212a' : 'rgba(30,30,30,0.65)';
  ctx.lineWidth = Math.max(1.4, L * 0.016);
  ctx.beginPath();
  if (mouthOpen > 0.05) {
    ctx.ellipse(L * 0.47, D * 0.05, L * 0.045, D * 0.13 * mouthOpen + 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = silhouette ? '#16212a' : '#7a3b3b';
    ctx.fill();
  } else {
    ctx.moveTo(L * 0.5, D * 0.04);
    ctx.quadraticCurveTo(L * 0.42, D * 0.1, L * 0.36, D * 0.08);
    ctx.stroke();
  }
  if (sp.shape === 'pike' && !silhouette) {
    ctx.fillStyle = '#f4f1e4';
    for (let i = 0; i < 4; i++) {
      const tx = L * (0.47 - i * 0.045);
      ctx.beginPath();
      ctx.moveTo(tx, D * 0.05); ctx.lineTo(tx - L * 0.012, D * 0.14); ctx.lineTo(tx - L * 0.026, D * 0.05);
      ctx.fill();
    }
  }
  if (sp.shape === 'cat' && !silhouette) {
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1.4, L * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, D * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.62, D * 0.3 * s, L * 0.72, D * 0.24 * s + Math.sin(tailPhase + s) * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.44, D * 0.14 * s);
      ctx.quadraticCurveTo(L * 0.56, D * 0.42 * s, L * 0.64, D * 0.46 * s);
      ctx.stroke();
    }
  }
  if (sp.id === 'lantern' && !silhouette) {
    // The lure: a stalk and a warm bulb.
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1.6, L * 0.018);
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -D * 0.4);
    ctx.quadraticCurveTo(L * 0.52, -D * 0.85, L * 0.62, -D * 0.62);
    ctx.stroke();
    const bulb = ctx.createRadialGradient(L * 0.62, -D * 0.6, 1, L * 0.62, -D * 0.6, L * 0.22);
    bulb.addColorStop(0, 'rgba(255,230,150,0.95)');
    bulb.addColorStop(0.35, 'rgba(255,205,90,0.55)');
    bulb.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = bulb;
    ctx.beginPath(); ctx.arc(L * 0.62, -D * 0.6, L * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(L * 0.62, -D * 0.6, Math.max(3, L * 0.045), 0, Math.PI * 2); ctx.fill();
  }
  if (sp.id === 'kingcarp' && !silhouette) {
    // A little crown of fin rays — he has earned it.
    ctx.fillStyle = '#f2c94c';
    const cx = L * 0.3, cy = -D * 0.52, s = L * 0.09;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy); ctx.lineTo(cx - s, cy - s * 0.9); ctx.lineTo(cx - s * 0.4, cy - s * 0.35);
    ctx.lineTo(cx, cy - s * 1.15); ctx.lineTo(cx + s * 0.4, cy - s * 0.35);
    ctx.lineTo(cx + s, cy - s * 0.9); ctx.lineTo(cx + s, cy);
    ctx.closePath(); ctx.fill();
  }

  // Eye.
  const eyeX = L * 0.36, eyeY = -D * 0.14, eyeR = Math.max(2.2, L * 0.035);
  ctx.fillStyle = silhouette ? '#0e161d' : '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = silhouette ? '#0e161d' : '#1d2b33';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
  if (!silhouette) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.55, eyeY - eyeR * 0.4, eyeR * 0.35, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

export function fishLengthPx(kg) {
  // Roughly cube-root scaling: a 0.1 kg fish ~46px, a 9 kg king ~210px.
  return 30 + Math.cbrt(kg) * 86;
}
