'use strict';
// ============ drawing a fish in ASCII: a density field in the fish's own coordinates ============
// s = 0 at the nose, growing toward the tail. y = across the body, negative = back (up), positive = belly (down)

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

function halfBody(P, s) {
  if (s < 0 || s > P.L) return 0;
  if (P.eel) return P.H * Math.min(1, s / 0.06) * (1 - 0.55 * s / P.L);
  if (P.gills) return P.H * Math.min(1, Math.sqrt(s / 0.12)) * (s < 0.2 ? 1.25 : 1) * (1 - 0.5 * Math.max(0, s - 0.45) / (P.L - 0.45));
  const k = P.pointy ? 0.95 : P.flat ? 0.45 : 0.6;
  const base = P.H * Math.pow(Math.sin(Math.PI * Math.min(s / (P.L * 1.25), 1)), k);
  const t0 = P.L * 0.78;
  return s > t0 ? base * (1 - (s - t0) / (P.L - t0) * 0.62) : base;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const k = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return [Math.hypot(px - ax - dx * k, py - ay - dy * k), k];
}

// region: 0 none, 1 body, 2 fin, 3 eye, 4 tail, 5 light ; d = density ; r = 0..1 across the body / along the fin
const OUT = { d: 0, reg: 0, r: 0 };
function put(d, reg, r) { OUT.d = d; OUT.reg = reg; OUT.r = r; return OUT; }

function jellyField(P, x, y, t, phase) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + phase);
  const rx = 0.27 * (1 + 0.1 * pulse), ry = 0.21 * (1 - 0.12 * pulse);
  if (y < 0.03) {
    const yy = Math.min(y, 0);
    const e = (x / rx) ** 2 + (yy / ry) ** 2;
    if (e < 1) {
      if (y > 0) { const frill = Math.abs(Math.sin(x * 60 + t * 3)); return put(0.5 + 0.4 * frill, 2, 0.2); }
      return put(smooth((1 - e) * 2.2) * (0.75 + 0.25 * Math.sin(x * 40)), 1, Math.sqrt(e));
    }
  }
  if (y > 0 && y < 0.62) {
    for (let i = 0; i < 7; i++) {
      const xi = -0.21 + i * 0.07 + Math.sin(t * 2 + y * 11 + i * 1.7 + phase) * 0.035 * y * 3;
      if (Math.abs(x - xi) < 0.011) return put(0.9 * (1 - y / 0.62), 2, y / 0.62);
    }
    if (y < 0.38) {
      const ax = 0.035 * Math.sin(y * 18 - t * 3 + phase), w = 0.05 * (1 - y / 0.38);
      if (Math.abs(x - ax) < w) return put(0.75 * (1 - Math.abs(x - ax) / w), 4, y / 0.38);
    }
  }
  return put(0, 0, 0);
}

function field(P, s, y, t, swim, phase) {
  if (P.jelly) return jellyField(P, s - P.L / 2, y, t, phase);
  const wavy = P.eel || P.gills;
  const amp = wavy ? 0.05 + 0.03 * swim : (0.012 + 0.07 * s * s);
  const wave = amp * Math.sin((wavy ? 9 : 5.5) * s - t * (2.2 + swim * 3) + phase);
  y -= wave;
  let best = 0, reg = 0, rr = 0;
  const hb = halfBody(P, s);

  if (hb > 0) {
    const d = 1 - Math.abs(y) / hb;
    if (d > 0) { const sc = 0.78 + 0.22 * Math.sin(s * 90 + Math.sin(y * 70) * 2) * Math.sin(y * 80); best = smooth(d * 1.45) * sc; reg = 1; rr = Math.abs(y) / hb; }
  }
  // swordfish nose
  if (P.sword && s < 0.02 && s > -0.32) {
    const w = 0.014 * (1 + s / 0.32) + 0.003;
    if (Math.abs(y + halfBody(P, 0.05) * 0.1) < w) { best = 0.9; reg = 1; rr = 0.5; }
  }
  // eye
  const es = P.L * (P.eel ? 0.04 : P.gills ? 0.08 : 0.13), ey = -halfBody(P, es) * 0.3, er = 0.014 + P.H * 0.05;
  const ed = (s - es) ** 2 + (y - ey) ** 2;
  if (ed < er * er) return put(ed < er * er * 0.2 ? 1 : 0.6, 3, 0);

  // back fin and belly fin, rays leaning toward the tail (manta: big flapping wings)
  for (let k = 0; k < 2; k++) {
    const F = k === 0 ? P.dors : P.anal; if (!F || F[2] <= 0) continue;
    const sb = clamp(s, 0, P.L), base = halfBody(P, sb) * 0.7;
    const out = k === 0 ? (-base - y) : (y - base);
    if (out <= 0) continue;
    let s0 = s - F[4] * out;
    s0 += 0.025 * Math.sin(t * (k ? 2.7 : 3.1) - 9 * s0 + k) * out * 4;
    const a = (s0 - F[0]) / (F[1] - F[0]);
    if (a <= 0 || a >= 1) continue;
    let len = F[2] * Math.pow(Math.sin(Math.PI * a), 0.65) * (0.55 + 0.6 * a);
    if (P.wings) len *= 0.55 + 0.45 * Math.sin(t * 1.8 + phase + (k ? Math.PI : 0));
    const r = out / len;
    if (r >= 1) continue;
    const rays = 0.22 + 0.78 * Math.pow(Math.abs(Math.cos(Math.PI * F[3] * a)), 4);
    const d = (1 - r * r) * rays * 0.9;
    if (d > best) { best = d; reg = 2; rr = r; }
  }
  // puffer spikes
  if (P.spikes && hb > 0) {
    const ay = Math.abs(y);
    if (ay > hb && ay < hb + 0.06 && Math.cos(s * 70) > 0.75) { const d = 0.8 * (1 - (ay - hb) / 0.06); if (d > best) { best = d; reg = 2; rr = 0.5; } }
  }
  // lionfish: long spiky rays from the sides
  if (P.pecto) {
    const fx = s - 0.18, fy = y - 0.04;
    const ang = Math.atan2(fy, fx), r = Math.hypot(fx, fy);
    if (fx > 0 && ang > 0.2 && ang < 1.5 && r < 0.32) {
      const d = (1 - r / 0.32) * Math.pow(Math.abs(Math.cos(ang * 14)), 6) * 0.9;
      if (d > best) { best = d; reg = 2; rr = r / 0.32; }
    }
  }
  // axolotl: feathery gills on the head and little legs
  if (P.gills) {
    const gx = 0.14, gy = -halfBody(P, 0.14) * 0.35;
    for (let k = 0; k < 4; k++) {
      const a = [-0.55, -0.95, -1.35, 0.45][k] + Math.sin(t * 2 + k + phase) * 0.1, L = 0.12 - (k % 2) * 0.015;
      const [dd, kk] = segDist(s, y, gx, gy, gx + Math.cos(a) * L, gy + Math.sin(a) * L);
      const feather = Math.abs(Math.sin(kk * 26)) * 0.013;
      if (dd < 0.009 + feather) { const d = 0.85 * (1 - kk * 0.4); if (d > best) { best = d; reg = 2; rr = 0.2 + kk * 0.6; } }
    }
    for (const lx of [0.3, 0.62]) {
      const hy = halfBody(P, lx);
      const [dl, kl] = segDist(s, y, lx, hy * 0.6, lx + 0.05 + Math.sin(t * 4 + lx * 9) * 0.02, hy + 0.07);
      if (dl < 0.014 && 0.8 > best) { best = 0.8; reg = 1; rr = 0.8 + kl * 0.2; }
    }
  }
  // tail
  if (P.tail !== 'none') {
    const root = P.L * 0.94, dx = s - root, dy = y;
    const r = Math.hypot(dx, dy);
    if (dx > -0.02 && r > 0.005) {
      let ang = Math.atan2(dy, dx);
      ang += 0.18 * Math.sin(t * 2.4 - r * 7 + phase) * smooth(r * 3);
      const sp = P.sp, aa = Math.abs(ang);
      if (aa < sp) {
        let len = P.tl;
        if (P.tail === 'fan') len *= (0.82 + 0.18 * Math.cos(ang * 2.6));
        else if (P.tail === 'fork') len *= 0.35 + 0.65 * smooth((aa - 0.05) / (sp * 0.7));
        else if (P.tail === 'double') len *= 0.75 + 0.25 * Math.abs(Math.sin(ang * 3));
        else if (P.tail === 'ribbon') len *= 1 - aa / sp;
        len *= 1 + 0.04 * Math.sin(t * 1.7 + ang * 5);
        const q = r / len;
        if (q < 1) {
          const rays = 0.22 + 0.78 * Math.pow(Math.abs(Math.cos(ang * 13)), 3);
          const edge = 1 - smooth((aa - sp + 0.25) / 0.25);
          const d = (1 - q * q * q) * rays * edge;
          if (d > best) { best = d; reg = 4; rr = q; }
        }
      }
    }
  }
  // side fin
  if (!P.eel && !P.wings && !P.gills) {
    const fx = s - P.L * 0.32, fy = y - P.H * 0.3;
    const ax = fx * 0.62 + fy * 0.78, ay = -fx * 0.78 + fy * 0.62;
    const flap = 0.5 + 0.5 * Math.sin(t * 6 + phase);
    const e = (ax / (0.06 + 0.03 * flap)) ** 2 + (ay / 0.02) ** 2;
    if (e < 1 && ax > -0.02) { const d = (1 - e) * 0.8; if (d > best * 0.9) { best = Math.max(best, d); reg = 2; rr = 0.5; } }
  }
  // whiskers (koi, catfish)
  if (P.whisk && s < 0.03 && s > -0.16) {
    for (const side of [1, -1]) {
      const wy = side * (0.02 + (-s) * 0.45) + Math.sin(t * 3 + s * 30 + side) * 0.012 + (P.flat ? 0.03 : 0);
      if (Math.abs(y - wy) < 0.011) { best = Math.max(best, 0.7); reg = 2; rr = 0.6; }
    }
  }
  // anglerfish lure
  if (P.lure) {
    const u = clamp((0.08 - s) / 0.18, 0, 1);
    if (s < 0.1 && s > -0.12) {
      const ly = -halfBody(P, 0.1) - 0.05 - Math.sin(u * Math.PI * 0.8) * 0.2;
      if (Math.abs(y - ly) < 0.01) { best = Math.max(best, 0.6); reg = 2; rr = 0.3; }
    }
    const bx = s + 0.1, by = y + 0.27 + Math.sin(t * 2) * 0.01;
    if (bx * bx + by * by < 0.035 * 0.035) return put(1, 5, 0);
  }
  return put(best, reg, rr);
}

// ----- characters
const RAMP_BODY = ' .:-=+*o%#8&B$@';
const RAMP_FIN = ' `.,:;!|/\\()<>{}';
const GLITCH = '█▓▒░#@$%&?!<>/\\|';
const PIXEL = ' ·░▒▒';
const COLC = new Map(); // colour strings, made once

// ----- colour of one cell -> [hue, sat, light]
function cellColor(f, sp, reg, d, s, y, r, t, tick, n) {
  const P = SHAPES[sp.shape];
  const swap = f.alt ? 180 : 0;
  const h1 = sp.h1 + f.jit + swap, h2 = sp.h2 + f.jit * 0.5 + swap;
  let h, sat = sp.lowsat ? 30 : 85, l;
  if (reg === 1) {
    h = h1; l = 30 + d * 42;
    const pat = sp.pat;
    if (pat === 'gradient') h = h1 + (h2 - h1) * clamp(s / P.L, 0, 1) * (sp.wide ? 1.6 : 0.5);
    else if (pat === 'stripes') { if (Math.sin(s * 48 + f.seed) > 0.35) { h = h2; l *= 0.6; } }
    else if (pat === 'bands') { if (Math.sin(s * 22 + 1.2) > 0.72) { sat = 5; l = 70 + d * 20; } }
    else if (pat === 'spots') { if (Math.sin(s * 60 + f.seed) * Math.sin(y * 70 + f.seed * 2) > 0.55) { h = h2; l *= 0.65; } }
    else if (pat === 'koi') { const k = Math.sin(s * 14 + f.seed) + Math.sin(y * 18 + s * 6 + f.seed); if (k > 0.6) { h = h2; sat = 95; } else { sat = 8; l = 62 + d * 25; } }
    else if (pat === 'neon') { if (Math.abs(y + 0.01) < P.H * 0.22) { h = h2; sat = 100; l = 55 + d * 20; } }
    else if (pat === 'split') { if (y > 0) { h = h2; l += 8; } }
    else if (pat === 'matrix') { l = 25 + n * 45; }
    else if (pat === 'checker') { if ((Math.floor(s * 28) + Math.floor(y * 28 + 50)) % 2) { h = h2; sat = Math.min(sat, 20); l = 70; } }
    else if (pat === 'scales') { const row = Math.floor(y * 40 + 50); if (Math.sin(s * 80 + (row % 2) * Math.PI) > 0.5) { h = h2; l *= 0.75; } }
    else if (pat === 'leopard') { const k = Math.sin(s * 45 + f.seed) * Math.sin(y * 55 + f.seed); if (k > 0.62) { sat = 20; l = 12; } else if (k > 0.42) h = h2; }
    else if (pat === 'zebra') { sat = 5; l = Math.sin(s * 40 + y * 18 + f.seed) > 0 ? 85 : 14 + d * 8; }
    else if (pat === 'sunset') { h = h1 + (h2 - h1) * clamp((y / (P.H || 0.2) + 1) / 2, 0, 1); sat = 95; }
    else if (pat === 'galaxy') { h = 245 + Math.sin(s * 9 + y * 7 + t * 0.3) * 35; sat = 70; l = 10 + d * 14; if (n > 0.9) { sat = 10; l = 92; } }
    if (!['gradient', 'sunset', 'galaxy', 'zebra', 'koi', 'matrix', 'checker'].includes(pat)) h += -s * 30 + y * 45;
    if (sp.pale) { sat = Math.min(sat, 25); l = Math.max(l, 55 + d * 30); }
    // a little volume: light on the back, shade under the belly
    l += y < 0 ? 9 * (1 - r) * Math.min(1, r / 0.3) : -5 * r;
  } else if (reg === 3) { return d > 0.9 ? [0, 0, 8] : [0, 0, 96]; }
  else if (reg === 5) { return [55, 100, 85]; }
  else { // fins and tail: lighter and see-through toward the tips
    h = reg === 4 ? h2 - Math.pow(r, 1.2) * 28 : h1 + (h2 - h1) * r - Math.pow(r, 1.4) * 30; l = (30 + d * 46) * (1 - 0.18 * r); sat = sp.lowsat ? 30 : 90;
    if (sp.pat === 'koi' || sp.pale) { sat = 15; l += 10; }
    if (sp.pat === 'galaxy') { h = 260 + r * 40; sat = 70; }
    if (sp.pat === 'zebra') { sat = 10; l = 55 + d * 20; }
  }
  // built-in effects
  const fx = sp.fx;
  if (fx === 'gold') { h = 44 + Math.sin(s * 20 + t * 3) * 6; sat = 95; l = 35 + d * 45 + Math.max(0, Math.sin(s * 14 - t * 4)) * 18; }
  else if (fx === 'rainbow') { h = (t * 60 + s * 300 + y * 120) % 360; sat = 95; l = 40 + d * 35; }
  else if (fx === 'holo') { h = (t * 80 + y * 600 + s * 220) % 360; sat = 65; l = 55 + d * 30; }
  else if (fx === 'plasma') { h = 270 + Math.sin(t * 2 + s * 12) * 70; sat = 100; l = 40 + d * 35; }
  else if (fx === 'fire') { h = 10 + n * 40 + Math.sin(t * 7 + s * 30) * 8; sat = 100; l = 40 + d * 40; }
  else if (fx === 'glitch') { h = hash(tick, Math.floor(s * 9)) * 360; sat = 90; l = 35 + d * 45; }
  else if (fx === 'void') { const edge = reg === 1 ? r > 0.72 : d < 0.45; h = sp.h2; sat = 60; l = edge ? 72 : 7 + d * 6; if (sp.ring && Math.abs(r - 0.55) < 0.08) { h = sp.h1; sat = 100; l = 65; } }
  else if (fx === 'chrome') { sat = 6; l = 28 + d * 50 + Math.sin(y * 40 + s * 10 + t * 2) * 16; }
  else if (fx === 'aurora') { h = 140 + Math.sin(t * 0.9 + s * 6 + y * 9) * 70; sat = 90; l = 40 + d * 38; }
  if (fx === 'glow') l = Math.min(92, l * 1.15 + 6 * Math.sin(t * 3 + s * 8));
  // mutations
  const m = f.mut;
  if (m === 'dore') { h = 45 + Math.sin(s * 18 + t * 3) * 5; sat = 90; l = 38 + d * 42 + Math.max(0, Math.sin(s * 12 - t * 4)) * 15; }
  else if (m === 'albinos') { sat = 12; l = 62 + d * 30; }
  else if (m === 'melan') { sat = 15; l = 12 + d * 25; }
  else if (m === 'arc') { h = (t * 60 + s * 300) % 360; sat = 95; }
  else if (m === 'holo') { h = (t * 80 + y * 600 + s * 220) % 360; sat = 60; l = Math.max(l, 55 + d * 30); }
  else if (m === 'lumi') { l = Math.min(92, l + 12 + 6 * Math.sin(t * 3)); }
  else if (m === 'chrome') { sat = 6; l = 28 + d * 50 + Math.sin(y * 40 + s * 10 + t * 2) * 16; }
  else if (m === 'neon') { const edge = reg === 1 ? r > 0.7 : d < 0.55; sat = 100; l = edge ? 66 : 9; }
  else if (m === 'galaxie') { h = 245 + Math.sin(s * 9 + y * 7 + t * 0.3) * 40; sat = 70; l = n > 0.9 ? 95 : 10 + d * 16; }
  else if (m === 'fantome') { sat = 25; l = Math.max(l, 60); h = 190; }
  return [h, sat, clamp(l, 3, 97)];
}

function isGlowing(f, sp) { return ['lumi', 'holo', 'neon', 'galaxie'].includes(f.mut) || ['glow', 'fire', 'plasma', 'holo', 'aurora'].includes(sp.fx) || sp.shape === 'angler'; }

// draw a fish at (x, y) px, size S px per unit, facing dir (-1..1), tilt ang
// opts: { cw, ch, tick, swim, dim (0..1 desaturate), bug (0..1 glitchiness), light, flat (one colour) }
function drawFish(ctx, f, x, y, S, dir, ang, t, o) {
  const sp = SPECIES_BY_ID[f.sp], P = SHAPES[sp.shape];
  if (Math.abs(dir) < 0.08) return 0;
  const cw = o.cw, ch = o.ch;
  const span = (P.L + P.tl + 0.35 + (P.sword ? 0.3 : 0)) * S * 0.75;
  const reachY = (P.jelly ? 0.65 : P.H + Math.max(P.dors[2], P.anal[2]) + 0.18) * S;
  const rx = Math.max(span, P.jelly ? reachY : 0), ry = reachY + span * Math.abs(Math.sin(ang || 0));
  const c0 = Math.floor((x - rx) / cw), c1 = Math.ceil((x + rx) / cw);
  const r0 = Math.floor((y - ry) / ch), r1 = Math.ceil((y + ry) / ch);
  if (P.jelly) ang = 0;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const mid = P.jelly ? P.L / 2 : (P.L + P.tl * 0.5) / 2;
  const tick = o.tick, cs = sp.cs, pixel = f.mut === 'pixel' || sp.fx === 'pixel';
  const ghost = f.mut === 'fantome';
  // babies are small, so they get fuller characters and brighter colours instead of looking washed out
  const young = clamp((0.7 - (f.growth ?? 1)) / 0.6, 0, 1);
  if (ghost) ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 2);
  let n = 0;
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      let px = c * cw + cw / 2 - x, py = r * ch + ch / 2 - y;
      if (pixel) { px = Math.round(px / (cw * 2)) * cw * 2; py = Math.round(py / (ch * 1.2)) * ch * 1.2; }
      let u = (px * ca + py * sa) / S;
      const v = (-px * sa + py * ca) / S;
      u /= dir;
      const s = mid - u;
      const F = field(P, s, v, t, o.swim || 0, f.seed);
      const reg = F.reg, d = F.d, fr = F.r;
      if (reg === 0 || d < (reg === 1 || reg === 3 || reg === 5 ? 0.06 : 0.16) * (1 - young * 0.6)) continue;
      const dc = young ? Math.min(1, d + young * 0.32) : d;
      const nz = hash(c * 7 + r, tick + ((c + r) & 3));
      let chr;
      if (reg === 3) chr = d > 0.9 ? '@' : 'o';
      else if (reg === 5) chr = '*';
      else if (pixel) chr = PIXEL[clamp(Math.ceil(d * 4), 1, 4)];
      else if (reg === 1) {
        if (cs) chr = cs[Math.floor(nz * cs.length)];
        else chr = RAMP_BODY[clamp(Math.floor(dc * (RAMP_BODY.length - 1) + (nz - 0.5) * 2.2), 1, RAMP_BODY.length - 1)];
      } else chr = RAMP_FIN[clamp(Math.floor(dc * (RAMP_FIN.length - 1) + (nz - 0.5) * 3), 1, RAMP_FIN.length - 1)];
      if ((sp.fx === 'glitch' || (o.bug && nz < o.bug * 0.25)) && nz > 0.6) chr = GLITCH[Math.floor(nz * 100) % GLITCH.length];
      if ((sp.pat === 'galaxy' || f.mut === 'galaxie') && reg === 1 && nz > 0.93) chr = '*';
      if (o.flat) ctx.fillStyle = o.flat;
      else {
        const col = cellColor(f, sp, reg, d, s, v, fr, t, tick, nz);
        let sat = col[1], l = col[2];
        if (young && sat > 12) { sat += (100 - sat) * young * 0.55; l += (60 - l) * young * 0.4; }
        if (o.dim) sat *= 1 - o.dim * 0.7;
        if (o.light) l = Math.min(95, l * o.light);
        if (pixel) l *= 0.7;
        if (o.vivid && sat > 18) { sat = Math.max(sat, 78); l = Math.min(88, l * 1.1 + 7); }
        const hh = ((col[0] % 360) + 360) % 360 | 0, key = hh * 1000000 + (sat | 0) * 1000 + (l | 0);
        let st = COLC.get(key); if (!st) { st = `hsl(${hh} ${sat | 0}% ${l | 0}%)`; if (COLC.size > 60000) COLC.clear(); COLC.set(key, st); }
        ctx.fillStyle = st;
      }
      ctx.fillText(chr, c * cw, r * ch);
      n++;
    }
  }
  if (ghost) ctx.globalAlpha = 1;
  return n;
}

// one still picture of a fish on a small canvas (shop, room, codex)
function fishBox(P) {
  if (P.jelly) return [0.62, 0.95];
  return [P.L + P.tl + (P.whisk || P.lure ? 0.15 : 0) + (P.sword ? 0.3 : 0), 2 * (P.H + Math.max(P.dors[2], P.anal[2]) * (P.wings ? 0.7 : 1)) + 0.12];
}
function paintFish(canvas, f, opts = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  if (!w || !h) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g0 = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  g0.addColorStop(0, opts.bg2 || '#0d1226'); g0.addColorStop(1, opts.bg || '#05060c');
  ctx.fillStyle = g0; ctx.fillRect(0, 0, w, h);
  const fs = opts.font || Math.max(5, Math.min(8, Math.round(h / 17)));
  ctx.font = `600 ${fs}px ui-monospace, "SF Mono", Menlo, monospace`; ctx.textBaseline = 'top';
  const sp = SPECIES_BY_ID[f.sp], P = SHAPES[sp.shape];
  const [total, tall] = fishBox(P);
  const g = opts.growth ?? f.growth ?? 1;
  const S = Math.min(w * 0.88 / total, h * 0.88 / tall) * (0.62 + 0.38 * g);
  const cx = w / 2 + (P.sword ? -S * 0.12 : 0), cy = h / 2 + (P.jelly ? -S * 0.12 : 0);
  drawFish(ctx, f, cx, cy, S, 1, 0, opts.t ?? 1.3, { cw: fs * 0.62, ch: fs, tick: 3, swim: 0, flat: opts.silhouette ? '#20243a' : null });
  if (opts.silhouette) { ctx.fillStyle = '#3a3f5c'; ctx.font = `700 ${Math.round(h / 3.5)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', w / 2, h / 2); ctx.textAlign = 'left'; }
}
