'use strict';
// ============ aquarium.ascii — the game ============
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const uid = () => Math.random().toString(36).slice(2, 10);
const now = () => Date.now();
function hashStr(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
function srand(seed) { let s = (seed % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';
const UI = '"IBM Plex Sans", system-ui, sans-serif';

// each kind of tank: price in the shop and its shape (width / height)
const TANK_INFO = { bocal: { price: 250, aspect: 1 }, terminal: { price: 600, aspect: 1.3 }, recif: { price: 1100, aspect: 1.6 }, abysse: { price: 2200, aspect: 0.85 } };
const MAX_TANKS = 6, WW = 1000; // every tank lives in its own world, 1000 units wide

// ---------------------------------------------------------------- save
const KEY = 'aquarium.ascii.v1';
let G = null;
function newTank(type) { return { id: uid(), type, cap: TANKS[type].cap, dirt: 0, deco: [], skin: 'classique' }; }
function freshSave(type) {
  const T = newTank(type);
  return {
    v: 2, cur: T.id, tanks: [T], octets: 150, food: 12,
    inv: [{ id: uid(), tier: 'e1', hue: 140, name: 'Œuf de bienvenue', pat: 'spots' }],
    eggs: [], fish: [], wall: [], codex: {}, decoInv: [], skins: ['classique'], room: { ...ROOM_DEFAULT }, owned: [], imported: [], sent: 0, sold: 0, earned: 0,
    shop: null, offers: null, last: now(), log: [],
  };
}
function migrate(s) {
  if (s.v === 1 && TANKS[s.tank]) {
    const T = { id: uid(), type: s.tank, cap: s.cap || TANKS[s.tank].cap, dirt: s.dirt || 0 };
    s.tanks = [T]; s.cur = T.id;
    for (const f of s.fish || []) f.tank = T.id;
    for (const e of s.eggs || []) { e.tank = T.id; e.x = null; }
    delete s.tank; delete s.cap; delete s.dirt; s.v = 2;
  }
  if (s.v !== 2 || !Array.isArray(s.tanks)) return null;
  s.decoInv = s.decoInv || []; s.skins = s.skins || ['classique']; s.room = { ...ROOM_DEFAULT, ...(s.room || {}) }; s.owned = s.owned || [];
  for (const T of s.tanks) { T.deco = (T.deco || []).filter((d) => DECOS[d.kind]); if (!TANK_SKINS[T.skin]) T.skin = 'classique'; }
  s.tanks = s.tanks.filter((T) => TANKS[T.type]);
  if (!s.tanks.length) return null;
  const ids = new Set(s.tanks.map((T) => T.id));
  if (!ids.has(s.cur)) s.cur = s.tanks[0].id;
  for (const f of s.fish) if (!ids.has(f.tank)) f.tank = s.tanks[0].id;
  for (const e of s.eggs) if (!ids.has(e.tank)) e.tank = s.tanks[0].id;
  return s;
}
// a fish has no nickname: it is called by its function / project
function fixNames() { for (const L of [G.fish, G.wall]) for (const f of L || []) if (SPECIES_BY_ID[f.sp]) f.name = SPECIES_BY_ID[f.sp].name; }
function save() { if (!G) return; fixNames(); G.last = now(); try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return migrate(s); } catch {} return null; }

const tankById = (id) => G && G.tanks.find((T) => T.id === id);
const cur = () => tankById(G.cur) || G.tanks[0];
const fishIn = (T) => (G ? G.fish.filter((f) => f.tank === T.id) : []);
const eggsIn = (T) => (G ? G.eggs.filter((e) => e.tank === T.id) : []);
const used = (T) => fishIn(T).length + eggsIn(T).length;
function tankName(T) { const same = G.tanks.filter((x) => x.type === T.type); return TANKS[T.type].name + (same.length > 1 ? ' ' + (same.indexOf(T) + 1) : ''); }

// ---------------------------------------------------------------- log
function log(msg) {
  G.log.push(msg); if (G.log.length > 4) G.log.shift();
  $('#log').innerHTML = G.log.map((m) => `<p>${esc(m)}</p>`).join('');
}

// ---------------------------------------------------------------- economy
function rollRarity(tier) {
  const d = EGG_TIERS.find((e) => e.id === tier).drop;
  let x = Math.random() * Object.values(d).reduce((a, b) => a + b, 0);
  for (const [k, w] of Object.entries(d)) { if ((x -= w) < 0) return k; }
  return 'C';
}
function hueDist(a, b) { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); }
function rollSpecies(rarity, eggHue) {
  const pool = SPECIES.filter((s) => s.r === rarity);
  const w = pool.map((s) => 1 + 2.5 * (1 - hueDist(s.h1, eggHue) / 180)); // the colour of the egg is a hint
  let x = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { if ((x -= w[i]) < 0) return pool[i]; }
  return pool[0];
}
function rollMutation(tier, T) {
  const boost = EGG_TIERS.find((e) => e.id === tier).boost;
  for (const [k, m] of Object.entries(MUTATIONS)) {
    let c = m.chance * boost;
    if (k === 'lumi' && T && T.type === 'abysse') c *= 2;
    if (Math.random() < c) return k;
  }
  return null;
}
function fishValue(f) {
  const sp = SPECIES_BY_ID[f.sp];
  let v = RARITIES[sp.r].value * (0.3 + 0.9 * f.growth);
  if (f.mut) v *= MUTATIONS[f.mut].value;
  if (f.alt) v *= 1.4;
  return v;
}
const STAGES = [[0.3, 'bébé'], [0.7, 'ado'], [1, 'adulte'], [Infinity, 'géant·e']];
function stageIdx(g) { return g >= 1 ? 3 : g >= 0.7 ? 2 : g >= 0.3 ? 1 : 0; }
function stage(g) { return STAGES[stageIdx(g)][1]; }
function nextStage(f) {
  const i = stageIdx(f.growth); if (i >= 3) return null;
  const need = RARITIES[SPECIES_BY_ID[f.sp].r].feed, lo = i ? STAGES[i - 1][0] : 0, hi = STAGES[i][0];
  return { name: STAGES[i + 1][1], left: Math.max(1, Math.ceil((hi - f.growth) * need - 1e-6)), pct: clamp((f.growth - lo) / (hi - lo), 0, 1) };
}
const prog = (p) => `<span class="prog"><i style="width:${Math.round(clamp(p, 0, 1) * 100)}%"></i></span>`;
function fmtAge(ms) { const m = Math.floor(ms / 60e3); if (m < 1) return 'quelques secondes'; if (m < 60) return `${m} min`; const h = Math.floor(m / 60); if (h < 24) return `${h} h ${String(m % 60).padStart(2, '0')}`; return `${Math.floor(h / 24)} j ${h % 24} h`; }
const fname = (f) => (f && SPECIES_BY_ID[f.sp] ? SPECIES_BY_ID[f.sp].name : (f && f.name) || '?');
function spName(f) { const sp = SPECIES_BY_ID[f.sp]; return (sp.src || sp.name) + (f.alt ? ' · variante' : ''); }

function makeShop() {
  const eggs = [];
  const tiers = ['e1', 'e1', 'e2', 'e2', 'e3', Math.random() < .6 ? 'e4' : 'e3', Math.random() < .35 ? 'e5' : 'e4'];
  for (const t of tiers) eggs.push({ id: uid(), tier: t, hue: Math.floor(rnd(0, 360)), pat: pick(['spots', 'stripes', 'plain', 'dots']), name: `Œuf ${EGG_TIERS.find((e) => e.id === t).name} ${pick(EGG_WORDS)}` });
  return { until: now() + 4 * 60e3, eggs };
}
function makeOffers() { return { until: now() + 3 * 60e3, mood: Object.fromEntries(COLLECTORS.map((c) => [c.id, rnd(0.8, 1.3)])) }; }

// ---------------------------------------------------------------- drawing helpers
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fitCanvas(cv) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return null;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, w, h, dpr };
}

// an egg, drawn (not ascii): s = its height
function drawEgg(c, x, y, s, e, crack = 0, t = 0) {
  const w = s * 0.76, hue = e.hue, tier = EGG_TIERS.findIndex((tt) => tt.id === e.tier);
  c.save(); c.translate(x, y);
  const wob = crack > 0.75 ? Math.sin(t * 22) * 0.12 * (crack - 0.75) * 4 : Math.sin(t * 1.6 + hue) * 0.03;
  c.rotate(wob);
  if (tier >= 3) { const gl = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.85); gl.addColorStop(0, `hsla(${tier === 4 ? (t * 60) % 360 : 45} 100% 70% / .35)`); gl.addColorStop(1, 'transparent'); c.fillStyle = gl; c.fillRect(-s, -s, s * 2, s * 2); }
  c.beginPath(); c.moveTo(0, -s / 2); c.bezierCurveTo(w * 0.64, -s / 2, w / 2, s * 0.44, 0, s / 2); c.bezierCurveTo(-w / 2, s * 0.44, -w * 0.64, -s / 2, 0, -s / 2);
  const gr = c.createRadialGradient(-w * 0.2, -s * 0.18, s * 0.05, 0, 0, s * 0.62);
  gr.addColorStop(0, `hsl(${hue} 90% 86%)`); gr.addColorStop(0.55, `hsl(${hue} 75% 62%)`); gr.addColorStop(1, `hsl(${hue + 20} 60% 32%)`);
  c.fillStyle = gr; c.fill();
  c.save(); c.clip();
  const R = srand(hashStr(e.id || e.name || 'x'));
  c.fillStyle = `hsla(${hue + 50} 80% ${tier >= 3 ? 80 : 40}% / .55)`;
  if (e.pat === 'spots') for (let i = 0; i < 7; i++) { c.beginPath(); c.arc((R() - 0.5) * w, (R() - 0.5) * s, s * (0.05 + R() * 0.07), 0, 7); c.fill(); }
  else if (e.pat === 'dots') for (let i = 0; i < 22; i++) { c.beginPath(); c.arc((R() - 0.5) * w, (R() - 0.5) * s, s * 0.022, 0, 7); c.fill(); }
  else if (e.pat === 'stripes') { c.lineWidth = s * 0.06; c.strokeStyle = c.fillStyle; for (let k = -1; k <= 1; k++) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-w / 2 + i * w / 8, k * s * 0.22 + (i % 2 ? -1 : 1) * s * 0.04); c.stroke(); } }
  if (tier === 4) { c.globalCompositeOperation = 'overlay'; const cg = c.createLinearGradient(-w / 2, -s / 2, w / 2, s / 2); for (let i = 0; i <= 4; i++) cg.addColorStop(i / 4, `hsl(${(t * 50 + i * 80) % 360} 100% 60%)`); c.fillStyle = cg; c.fillRect(-w, -s, w * 2, s * 2); c.globalCompositeOperation = 'source-over'; }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-w * 0.18, -s * 0.22, w * 0.1, s * 0.07, -0.5, 0, 7); c.fill();
  if (crack > 0.45) {
    c.strokeStyle = 'rgba(30,15,20,.75)'; c.lineWidth = Math.max(1, s * 0.025); c.beginPath();
    const n = crack > 0.8 ? 7 : 4; c.moveTo(-w * 0.42, -s * 0.02);
    for (let i = 1; i <= n; i++) c.lineTo(-w * 0.42 + i * w * 0.84 / n, -s * 0.02 + (i % 2 ? -1 : 1) * s * 0.07);
    c.stroke();
  }
  c.restore();
}
function paintEgg(cv, e) { const f = fitCanvas(cv); if (!f) return; f.c.clearRect(0, 0, f.w, f.h); drawEgg(f.c, f.w / 2, f.h / 2, Math.min(f.h * 0.86, f.w * 1.1), e, 0, 0); }

// ---------------------------------------------------------------- tank geometry (world units)
const GEO = {};
function geo(type) {
  if (GEO[type]) return GEO[type];
  const w = WW, h = WW / TANK_INFO[type].aspect;
  let g;
  if (type === 'bocal') {
    const R = w * 0.48, cx = w / 2, cy = h - R * 0.95;
    g = { kind: 'bowl', w, h, cx, cy, R, Rin: R * 0.955, top: cy - R * 0.8, bot: cy + R * 0.9, surf: cy - R * 0.5, foot: h };
    g.sand = g.bot - R * 0.15;
  } else {
    const fr = w * 0.022, lid = h * 0.075, base = h * 0.05;
    g = { kind: 'box', w, h, cx: w / 2, fr, lid, base, top: 0, surf: lid + h * 0.05, bot: h - base, Rin: w / 2 - fr };
    g.sand = g.bot - h * 0.12;
  }
  return (GEO[type] = g);
}
function chord(g, y) { if (g.kind === 'bowl') { const dy = y - g.cy; return Math.sqrt(Math.max(0, g.Rin * g.Rin - dy * dy)); } return g.Rin; }
function clampIn(g, p, mx, my) {
  const y0 = g.surf + my, y1 = Math.max(y0, g.sand - my * 0.35);
  p.y = clamp(p.y, y0, y1);
  const half = Math.max(0, chord(g, p.y) - mx);
  p.x = clamp(p.x, g.cx - half, g.cx + half);
}
function randIn(g, mx, my) { const p = { x: g.cx, y: rnd(g.surf + my, Math.max(g.surf + my, g.sand - my * 0.35)) }; const half = Math.max(0, chord(g, p.y) - mx); p.x = rnd(g.cx - half, g.cx + half); return p; }
function glassPath(c, g) {
  c.beginPath();
  if (g.kind === 'bowl') { const at = Math.asin((g.top - g.cy) / g.R), ab = Math.asin(Math.min(0.999, (g.foot - 2 - g.cy) / g.R)); c.arc(g.cx, g.cy, g.R, at, ab); c.arc(g.cx, g.cy, g.R, Math.PI - ab, Math.PI - at); c.closePath(); }
  else rrect(c, 0, g.lid * 0.6, g.w, g.h - g.lid * 0.6, g.w * 0.012);
}
function waterClip(c, g) {
  c.beginPath();
  if (g.kind === 'bowl') { c.arc(g.cx, g.cy, g.Rin, 0, Math.PI * 2); c.clip(); c.beginPath(); c.rect(0, g.surf, g.w, g.bot - g.surf); }
  else c.rect(g.fr, g.surf, g.w - 2 * g.fr, g.bot - g.surf);
  c.clip();
}

// ---------------------------------------------------------------- runtime state of each tank
const RT = new Map(), live = new Map();
// how rare fish show off in the water
const AURA = {
  E: { r: 1.0, a: 0.13, sp: 2, spark: 1.2, chars: ['·', '+'] },
  L: { r: 1.25, a: 0.26, sp: 2.6, spark: 5, chars: ['✦', '·', '+', '*'] },
  M: { r: 1.55, a: 0.36, sp: 3.2, spark: 12, chars: ['✦', '✧', '*', '·', '+', '★'] },
};
function rareHue(f, sp, t) {
  if (sp.r === 'M' || ['rainbow', 'holo'].includes(sp.fx) || f.mut === 'arc' || f.mut === 'holo') return (t * 50 + f.seed * 60) % 360;
  if (sp.fx === 'gold' || f.mut === 'dore') return 45;
  if (sp.fx === 'fire') return 20;
  return ((sp.h1 + (f.jit || 0) + (f.alt ? 180 : 0)) % 360 + 360) % 360;
}
function rt(T) { let r = RT.get(T.id); if (!r) { r = { pellets: [], bubbles: [], bugs: [], sparks: [], plankton: [], scene: null, water: 0 }; RT.set(T.id, r); } return r; }
function fishBase(T) { const g = geo(T.type); return Math.min(g.Rin * 2 * 0.31, (g.sand - g.surf) * 0.62); }
function fishSize(f, T) {
  const sp = SPECIES_BY_ID[f.sp];
  return fishBase(T) * (0.32 + 0.68 * f.growth) * (sp.small ? 0.8 : 1) * (sp.big ? 1.15 : 1) * (SHAPES[sp.shape].eel ? 0.72 : 1) * (f.size || 1) * (f.mut === 'geant' ? 1.3 : 1);
}
function ext(f, S) { const P = SHAPES[SPECIES_BY_ID[f.sp].shape]; if (P.jelly) return [S * 0.28, S * 0.42]; return [(P.L + P.tl) * S * 0.46, (P.H + Math.max(P.dors[2], P.anal[2]) * 0.55) * S]; }
function mouthOff(f, S) { const P = SHAPES[SPECIES_BY_ID[f.sp].shape]; return P.jelly ? 0 : (P.L + P.tl * 0.5) / 2 * S * 0.95; }
function liveOf(f, T) {
  let L = live.get(f.id);
  if (!L) { const g = geo(T.type), S = fishSize(f, T), [hx, hy] = ext(f, S), p = randIn(g, hx, hy); L = { x: p.x, y: p.y, vx: 0, vy: 0, dir: Math.random() < 0.5 ? 1 : -1, ang: 0, tx: p.x, ty: p.y, until: 0, swim: 0 }; live.set(f.id, L); }
  return L;
}

// decor of a tank, made once
function makeScene(T) {
  const g = geo(T.type), R = srand(hashStr(T.id) || 7);
  const bowl = g.kind === 'bowl', n = bowl ? 4 : 7, span = g.Rin * (bowl ? 1.4 : 1.8);
  const plants = [];
  for (let i = 0; i < n; i++) { const blades = 3 + Math.floor(R() * 3); plants.push({ x: g.cx - span / 2 + (i + 0.2 + R() * 0.6) * span / n, h: (bowl ? 140 : 160) + R() * (bowl ? 160 : 230), blades, hue: 95 + R() * 55, back: (T.type === 'recif' && blades >= 4) || R() < 0.55, ph: R() * 6 }); }
  const rocks = Array.from({ length: bowl ? 2 : 3 }, () => ({ x: g.cx - span * 0.45 + R() * span * 0.9, r: 34 + R() * 40, seed: R() * 99 }));
  const props = Array.from({ length: bowl ? 1 : 3 }, (_, i) => ({ x: g.cx + (bowl ? 0.25 * g.Rin : (i - 1) * g.Rin * 0.6 + (R() - 0.5) * 80), k: i, seed: R() * 9 }));
  return { plants, rocks, props };
}

// ---------------------------------------------------------------- simulation
let ptr = null, mode = null, chosenEgg = null, chosenDeco = null, selected = null;
function step(dt, t) { for (const T of G.tanks) stepTank(T, dt, t); }
function stepTank(T, dt, t) {
  const g = geo(T.type), R = rt(T), list = fishIn(T);
  T.dirt = Math.min(100, T.dirt + dt * (1 + 0.6 * list.length) / 60);

  for (const e of G.eggs) {
    if (e.tank !== T.id) continue;
    if (e.x == null) { const p = randIn(g, 60, 60); e.x = p.x; e.y = p.y; }
    e.y = Math.min(e.y + dt * 70, g.sand - 34);
    const half = Math.max(0, chord(g, e.y) - 34); e.x = clamp(e.x, g.cx - half, g.cx + half);
    if (!e.hatched && !e.busy && now() >= e.start + e.dur && now() > (e.retry || 0)) hatchRemote(e);
  }

  // pellets float, then sink very slowly
  for (const p of R.pellets) {
    if (p.y < g.sand - 8) { p.y += dt * 6; p.x += Math.sin(t * 1.5 + p.seed) * 0.2; const half = chord(g, p.y) - 10; p.x = clamp(p.x, g.cx - half, g.cx + half); }
    else { p.rest += dt; if (p.rest > 25) { p.gone = true; T.dirt = Math.min(100, T.dirt + 2); } }
  }
  R.pellets = R.pellets.filter((p) => !p.gone);

  const ptrOn = ptr && view === 'aqua' && T === cur() && now() - ptr.t < 4000;
  const E = [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i], L = liveOf(f, T), S = fishSize(f, T), [hx, hy] = ext(f, S);
    E.push([hx, hy, S]);
    let target = null, best = Infinity;
    if (T.dirt < 90) for (const p of R.pellets) { const d = Math.hypot(p.x - L.x, p.y - L.y); if (d < best) { best = d; target = p; } }
    let tx, ty, speed, side = 0;
    // turn around only when the grain is clearly behind; a grain over the body changes nothing, the fish just lines its mouth up
    if (target) {
      const dx = target.x - L.x, mo = mouthOff(f, S);
      if (L.fp !== target) { L.fp = target; L.fs = Math.abs(dx) > hx * 0.75 ? Math.sign(dx) : (Math.sign(L.dir) || 1); L.fd = Infinity; L.ft = now(); }
      else if (Math.abs(dx) > hx * 0.75 && Math.sign(dx) !== L.fs) { L.fs = Math.sign(dx); L.fd = Infinity; L.ft = now(); }
      // still not closer after a while (another fish in the way): one clean U-turn
      const md = Math.hypot(target.x - (L.x + L.fs * mo), target.y - L.y);
      if (md < L.fd - 4) { L.fd = md; L.ft = now(); } else if (now() - L.ft > 1800) { L.fs = -L.fs; L.fd = Infinity; L.ft = now(); }
      side = L.fs; tx = target.x - side * mo; ty = target.y; speed = 2.6;
    }
    else if (ptrOn) { const a = i * 2.4 + t * 0.35, rad = i ? 60 + i * 40 : 0; tx = ptr.x + Math.cos(a) * rad * 1.4; ty = ptr.y + Math.sin(a) * rad * 0.6; speed = 1.8; }
    else {
      if (now() > L.until || Math.hypot(L.tx - L.x, L.ty - L.y) < 30) { const p = randIn(g, hx, hy); L.tx = p.x; L.ty = p.y; L.until = now() + rnd(3000, 8000); }
      tx = L.tx; ty = L.ty; speed = T.dirt > 75 ? 0.45 : 0.8;
    }
    const k = 0.9 * speed;
    L.vx = (L.vx + (tx - L.x) * k * dt) * Math.pow(0.3, dt);
    L.vy = (L.vy + (ty - L.y) * k * dt) * Math.pow(0.3, dt);
    const v = Math.hypot(L.vx, L.vy), maxV = (60 + S * 0.55) * speed;
    if (v > maxV) { L.vx *= maxV / v; L.vy *= maxV / v; }
    L.x += L.vx * dt; L.y += L.vy * dt;
    const wantDir = target ? side : Math.abs(L.vx) > 5 ? Math.sign(L.vx) : 0;
    if (wantDir) L.dir += (wantDir - L.dir) * Math.min(1, dt * 3.2);
    const ta = clamp(Math.atan2(L.vy, Math.abs(L.vx) + 40), -0.3, 0.3);
    L.ang += (ta - L.ang) * Math.min(1, dt * 2);
    L.swim = clamp(v / maxV, 0, 1);
    if (target && Math.abs(L.dir) > 0.8) { const mo = mouthOff(f, S), mx = L.x + Math.sign(L.dir) * mo, ahead = (target.x - L.x) * Math.sign(L.dir), tol = Math.max(14, S * 0.12); if (Math.hypot(target.x - mx, target.y - L.y) < tol || (ahead > mo * 0.55 && ahead < mo + tol && Math.abs(target.y - L.y) < tol)) { target.gone = true; eat(f, T); } }
  }
  // collisions: every fish is an ellipse around its whole body, they push each other instead of overlapping
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < list.length; i++) {
      const A = liveOf(list[i], T);
      for (let j = i + 1; j < list.length; j++) {
        const B = liveOf(list[j], T), sx = E[i][0] + E[j][0], sy = E[i][1] + E[j][1];
        const nx = (B.x - A.x) / sx, ny = (B.y - A.y) / sy, d = Math.hypot(nx, ny);
        if (d >= 1) continue;
        const dd = d || 0.01, ux = d ? nx / dd : (Math.random() - 0.5), uy = d ? ny / dd : 1;
        const push = 1 - dd, wa = E[j][2] / (E[i][2] + E[j][2]), wb = 1 - wa; // the small one moves more
        const mx = ux * push * sx, my = uy * push * sy;
        A.x -= mx * wa; A.y -= my * wa; B.x += mx * wb; B.y += my * wb;
        const rel = (B.vx - A.vx) * ux + (B.vy - A.vy) * uy;
        if (rel < 0) { A.vx += ux * rel * 0.5; A.vy += uy * rel * 0.5; B.vx -= ux * rel * 0.5; B.vy -= uy * rel * 0.5; }
      }
      for (const e of G.eggs) { // eggs are obstacles too
        if (e.tank !== T.id || e.x == null) continue;
        const sx = E[i][0] + 26, sy = E[i][1] + 34, nx = (A.x - e.x) / sx, ny = (A.y - e.y) / sy, d = Math.hypot(nx, ny);
        if (d < 1 && d > 0) { A.x += nx / d * (1 - d) * sx; A.y += ny / d * (1 - d) * sy; }
      }
    }
  }
  for (let i = 0; i < list.length; i++) clampIn(g, liveOf(list[i], T), E[i][0] * 0.92, E[i][1]);
  R.pellets = R.pellets.filter((p) => !p.gone);

  for (const dd of T.deco || []) { // decorations that make bubbles
    const rate = dd.kind === 'bulleur' ? 7 : dd.kind === 'plongeur' ? 1.2 : dd.kind === 'coffre' ? 0.5 : 0;
    if (rate && Math.random() < dt * rate) R.bubbles.push({ x: dd.x + (dd.kind === 'plongeur' ? 10 : 0) + rnd(-6, 6), y: g.sand + 10 - (dd.kind === 'plongeur' ? 150 : dd.kind === 'coffre' ? 80 : 40), vy: rnd(60, 110), r: rnd(3, 8) });
  }
  if (Math.random() < dt * (T.type === 'abysse' ? 0.8 : 1.6)) { const x = g.cx + (Math.random() - 0.5) * chord(g, g.sand) * 1.6; R.bubbles.push({ x, y: g.sand, vy: rnd(40, 90), r: rnd(3, 9) }); }
  for (const p of R.bubbles) { p.y -= p.vy * dt; p.x += Math.sin(t * 2 + p.y * 0.03) * 0.4; }
  R.bubbles = R.bubbles.filter((p) => p.y > g.surf + 4);
  for (const f of list) { // rare fish leave sparkles behind them
    const sp = SPECIES_BY_ID[f.sp], A = AURA[sp.r]; if (!A || !A.spark) continue;
    if (Math.random() < dt * A.spark) { const L = liveOf(f, T), S = fishSize(f, T), [hx, hy] = ext(f, S), back = -Math.sign(L.dir || 1);
      const tail = Math.random() < 0.6; R.sparks.push({ x: L.x + (tail ? back * hx * rnd(0.5, 1) : rnd(-hx, hx) * 0.7), y: L.y + rnd(-hy, hy) * 0.6, vx: back * rnd(10, 40), vy: rnd(-25, -5), life: rnd(0.8, 1.8), ch: pick(A.chars), h: rareHue(f, sp, t) + rnd(-20, 20), float: true }); }
  }
  for (const s of R.sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; if (!s.float) s.vy += 40 * dt; }
  R.sparks = R.sparks.filter((s) => s.life > 0);
  while (R.plankton.length < 34) { const p = randIn(g, 0, 0); R.plankton.push({ x: p.x, y: p.y, s: rnd(0.3, 1), h: rnd(170, 220), ph: rnd(0, 6) }); }
  for (const p of R.plankton) { p.x += (10 * p.s + Math.sin(t * 0.5 + p.ph) * 5) * dt; if (Math.abs(p.x - g.cx) > chord(g, p.y)) p.x = g.cx - chord(g, p.y) + 2; }

  // dirty water = crashing code floating around
  const want = Math.floor(T.dirt / 4);
  while (R.bugs.length < want) { const p = randIn(g, 60, 20); R.bugs.push({ x: p.x, y: p.y, vx: rnd(-10, 10), vy: rnd(-5, 5), txt: pick(BUGS), h: pick([0, 12, 30, 48, 90]), seed: Math.random() * 9 }); }
  if (R.bugs.length > want) R.bugs.length = want;
  for (const b of R.bugs) { b.x += (b.vx + Math.sin(t * 0.7 + b.seed) * 6) * dt; b.y += (b.vy + Math.cos(t * 0.5 + b.seed) * 4) * dt; const p = { x: b.x, y: b.y }; clampIn(g, p, 50, 12); if (p.x !== b.x) b.vx *= -1; if (p.y !== b.y) b.vy *= -1; b.x = p.x; b.y = p.y; }
  if (R.water > 0) R.water -= dt;
}

function eat(f, T) {
  const need = RARITIES[SPECIES_BY_ID[f.sp].r].feed;
  let gain = 1 / need;
  if (T.dirt > 85) { log(`${f.name} recrache la granule : l’eau est trop sale`); return; }
  if (T.dirt > 70) gain *= 0.5;
  const before = stageIdx(f.growth);
  f.growth = Math.min(1, f.growth + gain); f.fed = (f.fed || 0) + 1;
  const L = liveOf(f, T), S = fishSize(f, T);
  rt(T).sparks.push({ x: L.x + Math.sign(L.dir) * mouthOff(f, S), y: L.y - 10, vx: 0, vy: -40, life: 0.8, ch: '+1', h: 140 });
  if (stageIdx(f.growth) !== before) { log(`${f.name} est maintenant ${stage(f.growth)} ! Pense à refaire sa photo`); burst(T, L.x, L.y, 22); dotTab('fish'); }
  else { const n = nextStage(f); log(`${f.name} a mangé · ${n ? `encore ${n.left} granule${n.left > 1 ? 's' : ''} avant ${n.name}` : 'taille max'}`); }
  if (selected === f.id) showCard(f);
  if (view === 'fish') renderFiches();
  save();
}
function burst(T, x, y, n = 12) { const R = rt(T); for (let i = 0; i < n; i++) R.sparks.push({ x, y, vx: rnd(-120, 120), vy: rnd(-140, 20), life: rnd(0.6, 1.4), ch: pick(['+', '*', '·', '✦']), h: rnd(0, 360) }); }

// ---------------------------------------------------------------- hatching and naming
let nameQueue = [];
// every species exists once in the whole game: the server hands out a free one
function hatchRemote(e) {
  if (typeof logged !== 'function' || !logged()) { e.wait = true; e.retry = now() + 10000; return; }
  e.busy = true; e.wait = false;
  const fid = uid();
  api('species/hatch', 'POST', { r: rollRarity(e.tier), hue: e.hue, fid })
    .then(({ sp }) => { e.busy = false; if (e.hatched || !G.eggs.includes(e)) return; e.hatched = true; hatch(e, sp, fid); })
    .catch((err) => { e.busy = false; e.retry = now() + 20000; log(err.message || 'Éclosion impossible pour l’instant, on réessaie'); });
}
function hatch(e, spId, fid) {
  const T = tankById(e.tank) || cur();
  const sp = SPECIES_BY_ID[spId] || rollSpecies(rollRarity(e.tier), e.hue);
  const f = { id: fid || uid(), reg: true, tank: T.id, sp: sp.id, mut: rollMutation(e.tier, T), alt: false, jit: Math.round(rnd(-14, 14)), seed: rnd(0, 6.28), size: rnd(0.9, 1.12), name: '', growth: 0.04, fed: 0, born: now() };
  G.fish.push(f);
  const L = liveOf(f, T); L.x = e.x; L.y = e.y - 20;
  G.eggs = G.eggs.filter((x) => x !== e);
  burst(T, e.x, e.y, 26);
  const isNew = !G.codex[sp.id]; G.codex[sp.id] = true;
  nameQueue.push({ f, isNew });
  save();
  if ($('#modal').hidden) nextName();
}
function tagsHtml(f) {
  const sp = SPECIES_BY_ID[f.sp], R = RARITIES[sp.r];
  return `<span class="tag" style="color:${R.color}">${R.name}</span>${f.mut ? `<span class="tag" style="color:${MUTATIONS[f.mut].color}">${MUTATIONS[f.mut].name}</span>` : ''}${f.alt ? '<span class="tag" style="color:#ffb3e6">variante</span>' : ''}`;
}
function nextName() {
  const q = nameQueue.shift(); if (!q) return;
  const f = q.f, sp = SPECIES_BY_ID[f.sp], R = RARITIES[sp.r];
  openModal(`
    <h3>Un œuf a éclos !</h3>
    <p>C’est <b style="color:${R.color};font-size:1.3em">${esc(sp.name)}</b> <small>(${esc(sp.src || '')})</small></p>
    <div>${tagsHtml(f)}${q.isNew ? '<span class="tag" style="color:var(--mint)">nouveau dans le journal</span>' : ''}</div>
    <canvas id="m-fish"></canvas>
    <div class="acts"><button class="btn pink" id="m-ok">Le prendre en photo</button></div>`);
  paintFish($('#m-fish'), f, { growth: 0.5 });
  const done = () => {
    f.name = sp.name;
    takePhoto(f, true);
    closeModal(); log(`${f.name} est né·e !`);
  };
  $('#m-ok').onclick = done;
}
function takePhoto(f, first) {
  const prev = G.wall.find((w) => w.id === f.id);
  const shot = { id: f.id, name: f.name, sp: f.sp, mut: f.mut, alt: f.alt, jit: f.jit, seed: f.seed, size: f.size, growth: f.growth, date: now(), status: prev ? prev.status : '' };
  if (prev) Object.assign(prev, shot); else G.wall.push(shot);
  const fl = $('#flash'); fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 60);
  if (!first) log(`Clic ! Nouvelle photo de ${f.name} (${stage(f.growth)}) accrochée dans ta chambre`);
  save(); dotTab('codex');
}

// ---------------------------------------------------------------- drawing a tank (in its world units)
const WATER = { bocal: [[22, 92, 128], [6, 32, 56]], terminal: [[8, 56, 34], [1, 14, 8]], recif: [[14, 88, 136], [3, 24, 58]], abysse: [[16, 12, 44], [2, 1, 8]] };
const LED = { terminal: '93,255,138', recif: '220,240,255', abysse: '170,120,255' };
const DF = 20; // size of the ascii text used for decor, in world units

function drawWeed(c, x, base, h, hue, sat, lig, ph, t, w0) {
  let px = x, py = base;
  for (let i = 1; i <= 9; i++) {
    const k = i / 9, nx = x + Math.sin(t * 1.1 + ph + k * 2.4) * k * h * 0.13 + Math.sin(ph * 3) * k * h * 0.12, ny = base - k * h;
    c.strokeStyle = `hsl(${hue} ${sat}% ${lig + k * 16}%)`; c.lineWidth = w0 * (1 - k * 0.7);
    c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); px = nx; py = ny;
  }
}
function drawPlant(c, T, p, t, base) {
  const ty = T.type, Lk = look(T), pl = Lk.plant;
  const hue = pl ? pl.h + (p.hue - 120) * (pl.spread ?? 0.4) * 3 : ty === 'recif' ? (p.hue * 3) % 360 : p.hue;
  const sat = pl ? pl.s : 55, lig = (p.back ? 18 : 26) + (pl && pl.l || 0);
  if (ty === 'recif' && p.blades >= 4) { // a branching coral
    const br = (x, y, a, len, d) => { if (d > 3) return; const sw = Math.sin(t * 0.8 + p.ph + d) * 0.06; const nx = x + Math.cos(a + sw) * len, ny = y + Math.sin(a + sw) * len; c.strokeStyle = `hsl(${hue} 45% ${lig + 4 + d * 5}%)`; c.lineWidth = 16 - d * 3.5; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); br(nx, ny, a - 0.45, len * 0.72, d + 1); br(nx, ny, a + 0.4, len * 0.7, d + 1); };
    br(p.x, base, -Math.PI / 2, p.h * 0.35, 0); return;
  }
  for (let b = 0; b < p.blades; b++) drawWeed(c, p.x + (b - p.blades / 2) * 12, base + 4, p.h * (0.6 + 0.4 * ((b * 37 % 10) / 10)), hue + b * 4, sat, lig, p.ph + b * 1.3, t, 16);
  if (pl && pl.glow) { c.fillStyle = `hsla(${hue + 40} 100% 70% / ${0.5 + 0.3 * Math.sin(t * 2 + p.ph)})`; c.beginPath(); c.arc(p.x, base - p.h * 0.9, 6, 0, 7); c.fill(); }
}
function drawRock(c, T, r, base) {
  const R = srand(Math.floor(r.seed * 1000) + 1), pts = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; pts.push([r.x + Math.cos(a) * r.r * 1.4 * (0.85 + R() * 0.3), base + 6 + Math.sin(a) * r.r * (0.8 + R() * 0.35)]); }
  const col = look(T).rock;
  const gr = c.createLinearGradient(0, base - r.r, 0, base + 6); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
  c.fillStyle = gr; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
}
function drawProp(c, T, pr, t, base) {
  c.font = `700 ${DF}px ${MONO}`; c.textBaseline = 'top';
  const lines = (arr, col, x = pr.x) => { c.fillStyle = col; const w = Math.max(...arr.map((l) => l.length)) * DF * 0.62; arr.forEach((l, k) => c.fillText(l, x - w / 2, base - (arr.length - k) * DF + 6)); };
  if (T.type === 'bocal') lines(['    |>    ', '   /^\\    ', '  |[ ]|_  ', '  | _ |"| ', ' _|_|_|_|_'], '#b9bfd8');
  else if (T.type === 'terminal') { lines(['.--------.', '|[====] o|', '|[====] o|', '|[====] o|', "'--------'"], '#3ccf6a'); }
  else if (T.type === 'recif') { if (pr.k === 1) lines(['  \\|/  ', ' -}*{- ', '  /|\\  '], '#ff9f43'); else if (pr.k === 2) lines(['(@@)', ' )( '], '#c77dff'); else lines([' _..._ ', '(o o o)', " `---' "], '#ff7fb5'); }
  else { if (pr.k === 0) lines(['  .-.  ', ' (x x) ', '  |=|  '], '#5d5785'); else if (pr.k === 1) { lines(['  /\\  ', ' /  \\ ', '/____\\'], '#3e3760'); for (let k = 0; k < 6; k++) { c.fillStyle = `hsla(20 90% 60% / ${0.6 - k * 0.09})`; c.fillText('°', pr.x + Math.sin(t * 3 + k) * 6, base - (4 + k * 1.4 + ((t * 2) % 1.4)) * DF); } } }
}

function drawTankWorld(c, T, t, o) {
  const g = geo(T.type), R = rt(T), d = T.dirt / 100, k = o.k, Lk = look(T);
  if (!R.scene) R.scene = makeScene(T);
  const S0 = R.scene;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // shadow on the furniture
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(g.cx, g.h - 4, g.w * (g.kind === 'bowl' ? 0.3 : 0.52), 16, 0, 0, 7); c.fill();
  // the back of the glass
  glassPath(c, g); c.fillStyle = `rgba(${Lk.glass},.06)`; c.fill();

  c.save(); waterClip(c, g);
  const [top, bot] = Lk.water, mix = (col, kk) => col.map((v, i) => Math.round(v + ([62, 60, 20][i] - v) * kk));
  const gr = c.createLinearGradient(0, g.surf, 0, g.bot);
  gr.addColorStop(0, `rgb(${mix(top, d * 0.75)})`); gr.addColorStop(1, `rgb(${mix(bot, d * 0.75)})`);
  c.fillStyle = gr; c.fillRect(0, g.surf, g.w, g.bot - g.surf);
  // light from the lid / the room
  c.globalCompositeOperation = 'lighter';
  if (g.kind === 'box') { const lg = c.createLinearGradient(0, g.surf, 0, g.surf + 260); lg.addColorStop(0, `rgba(${Lk.led},${0.14 * (1 - d * 0.6)})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = lg; c.fillRect(0, g.surf, g.w, 260); }
  if (Lk.shaft) for (let i = 0; i < 4; i++) {
    const x = g.cx - g.Rin + (i * 0.26 + 0.06) * g.Rin * 2 + Math.sin(t * 0.15 + i * 2) * 40, w = 50 + i * 16;
    const lg = c.createLinearGradient(0, g.surf, 0, g.bot); lg.addColorStop(0, `rgba(${Lk.shaft},${0.1 * (1 - d)})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(x, g.surf); c.lineTo(x + w, g.surf); c.lineTo(x + w + 180, g.bot); c.lineTo(x + 130, g.bot); c.fill();
  }
  // shimmer under the surface
  if (!o.mini) for (let i = 0; i < 26; i++) { const x = g.cx - g.Rin + ((i * 97 + t * 30 * (1 + (i % 3))) % (g.Rin * 2)), y = g.surf + 14 + (i % 5) * 16 + Math.sin(t + i) * 6, a = 0.08 + 0.08 * Math.sin(t * 2 + i); c.fillStyle = `rgba(200,240,255,${a * (1 - d)})`; c.beginPath(); c.ellipse(x, y, 26, 3, 0, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  drawParticles(c, g, Lk, t, o.mini);
  for (const p of R.plankton) { c.fillStyle = `hsla(${p.h} 70% 75% / ${0.12 + p.s * 0.22})`; c.fillRect(p.x, p.y, 3 + p.s * 2, 3 + p.s * 2); }

  // decor behind
  const base = g.sand + 10;
  for (const p of S0.plants) if (p.back) drawPlant(c, T, p, t, base);
  for (const r of S0.rocks) drawRock(c, T, r, base);
  for (const pr of S0.props) drawProp(c, T, pr, t, base);
  for (const dd of T.deco || []) drawDeco(c, dd.kind, dd.x, base, t);
  if (o.decoMode) for (const dd of T.deco || []) { c.strokeStyle = 'rgba(98,245,184,.7)'; c.setLineDash([10, 8]); c.lineWidth = 3 / k; rrect(c, dd.x - DECOS[dd.kind].w / 2 - 10, base - 240, DECOS[dd.kind].w + 20, 250, 16); c.stroke(); c.setLineDash([]); }

  // glow behind glowing fish
  const list = fishIn(T);
  for (const f of list) {
    const sp = SPECIES_BY_ID[f.sp]; if (!isGlowing(f, sp)) continue;
    const L = liveOf(f, T), S = fishSize(f, T), boost = T.type === 'abysse' || Lk.abyss ? 2 : 1;
    const hg = c.createRadialGradient(L.x, L.y, 0, L.x, L.y, S * 0.9);
    hg.addColorStop(0, `hsla(${sp.fx === 'fire' ? 30 : f.mut === 'lumi' ? 180 : sp.h1} 90% 60% / ${0.09 * boost})`); hg.addColorStop(1, 'transparent');
    c.fillStyle = hg; c.fillRect(L.x - S, L.y - S, S * 2, S * 2);
  }
  // eggs
  for (const e of G ? G.eggs : []) {
    if (e.tank !== T.id || e.x == null) continue;
    const p = clamp((now() - e.start) / e.dur, 0, 1);
    drawEgg(c, e.x, e.y, 70, e, p, t);
    if (!o.mini) { c.font = `800 ${12 / k}px ${UI}`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(e.wait ? 'connecte-toi pour l’éclore' : e.busy ? '…' : `${Math.max(0, Math.ceil((e.start + e.dur - now()) / 1000))} s`, e.x, e.y + 44); c.textAlign = 'left'; }
  }
  // bloom: a blurred copy of the water added on top
  if (o.glow) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const cv0 = c.canvas, gw = Math.ceil(cv0.width / 4), gh = Math.ceil(cv0.height / 4); if (glow.width !== gw || glow.height !== gh) { glow.width = gw; glow.height = gh; } else gctx.clearRect(0, 0, gw, gh);
    gctx.drawImage(cv0, 0, 0, glow.width, glow.height);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Lk.bloom ?? 0.32;
    c.filter = 'blur(8px)'; c.drawImage(glow, 0, 0, cv0.width, cv0.height); c.filter = 'none';
    c.restore();
  }
  // fish
  const tick = Math.floor(t * 9), dim = clamp((T.dirt - 50) / 50, 0, 1), bug = clamp((T.dirt - 75) / 25, 0, 1);
  const fs = o.fs, cw = fs * 0.62;
  for (const f of list) { // a soft shadow behind each fish so it reads on bright water
    const L = liveOf(f, T), [hx, hy] = ext(f, fishSize(f, T));
    c.save(); c.translate(L.x, L.y); c.scale(1, hy / hx);
    const sg2 = c.createRadialGradient(0, 0, 0, 0, 0, hx); sg2.addColorStop(0, `rgba(0,6,18,${0.62 - d * 0.15})`); sg2.addColorStop(0.6, `rgba(0,6,18,${0.4 - d * 0.1})`); sg2.addColorStop(1, 'rgba(0,6,18,0)');
    c.fillStyle = sg2; c.fillRect(-hx, -hx, hx * 2, hx * 2); c.restore();
  }
  for (const f of list) { // auras: épique a soft glow, légendaire a pulsing halo, mythique a big shifting one
    const sp = SPECIES_BY_ID[f.sp], A = AURA[sp.r] || (f.mut && ['holo', 'arc', 'galaxie', 'lumi', 'dore'].includes(f.mut) ? AURA.E : null); if (!A) continue;
    const L = liveOf(f, T), [hx] = ext(f, fishSize(f, T)), hue = rareHue(f, sp, t), pulse = 0.75 + 0.25 * Math.sin(t * A.sp + f.seed);
    c.save(); c.globalCompositeOperation = 'lighter';
    const ag = c.createRadialGradient(L.x, L.y, 0, L.x, L.y, hx * A.r); ag.addColorStop(0, `hsla(${hue} 100% 60% / ${A.a * pulse})`); ag.addColorStop(0.5, `hsla(${hue} 100% 55% / ${A.a * 0.4 * pulse})`); ag.addColorStop(1, `hsla(${hue} 100% 50% / 0)`);
    c.fillStyle = ag; c.fillRect(L.x - hx * A.r, L.y - hx * A.r, hx * A.r * 2, hx * A.r * 2);
    if (sp.r === 'M') { // light rays turning around mythical fish
      c.translate(L.x, L.y); c.rotate(t * 0.4 + f.seed);
      for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); const rg = c.createLinearGradient(0, 0, hx * 1.7, 0); rg.addColorStop(0, `hsla(${(hue + i * 30) % 360} 100% 70% / ${0.16 * pulse})`); rg.addColorStop(1, 'hsla(0 0% 100% / 0)'); c.fillStyle = rg; c.beginPath(); c.moveTo(0, 0); c.lineTo(hx * 1.7, -hx * 0.12); c.lineTo(hx * 1.7, hx * 0.12); c.fill(); }
    }
    c.restore();
  }
  c.font = `800 ${fs}px ${MONO}`; c.textBaseline = 'top';
  for (const f of list) {
    const L = liveOf(f, T);
    drawFish(c, f, L.x, L.y, fishSize(f, T), L.dir, L.ang, t, { cw, ch: fs, tick, swim: L.swim || 0, dim, bug, vivid: true, light: (T.type === 'abysse' || Lk.abyss) && isGlowing(f, SPECIES_BY_ID[f.sp]) ? 1.15 : 0 });
  }
  // pellets
  c.font = `800 ${o.mini ? 26 : 12 / k}px ${MONO}`;
  for (const p of R.pellets) { c.fillStyle = p.rest > 15 ? '#6b5a2a' : `hsl(35 100% ${62 + Math.sin(t * 6 + p.seed) * 10}%)`; c.fillText(p.ch, p.x - 4, p.y - 6); }
  // decor in front, sand
  for (const p of S0.plants) if (!p.back) drawPlant(c, T, p, t, base);
  const sc = Lk.sand;
  const sg = c.createLinearGradient(0, g.sand, 0, g.bot); sg.addColorStop(0, sc[0]); sg.addColorStop(1, sc[1]);
  c.fillStyle = sg; c.beginPath(); c.moveTo(0, g.bot);
  const ph = hashStr(T.id) % 7;
  for (let x = 0; x <= g.w; x += 20) c.lineTo(x, g.sand + Math.sin(x * 0.011 + ph) * 9 + Math.sin(x * 0.033) * 4);
  c.lineTo(g.w, g.bot); c.fill();
  if (Lk.glowSand) { for (let i = 0; i < 30; i++) { const x = hash(i, 71) * g.w, y = g.sand + 20 + hash(i, 72) * (g.bot - g.sand - 24), a = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); c.fillStyle = `hsla(${i % 2 ? 300 : 180} 100% 70% / ${a})`; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } }
  if (Lk.lava) { c.strokeStyle = `rgba(255,${110 + 40 * Math.sin(t * 2) | 0},30,.8)`; c.lineWidth = 4; for (let i = 0; i < 5; i++) { const x0 = hash(i, 81) * g.w; c.beginPath(); c.moveTo(x0, g.sand + 16); c.lineTo(x0 + 30, g.sand + 34); c.lineTo(x0 + 10, g.sand + 56); c.stroke(); } }
  if (!Lk.sandText) { const RR = srand(hashStr(T.id) + 3); for (let i = 0; i < 40; i++) { c.fillStyle = `hsla(${30 + RR() * 30} 30% ${RR() < 0.5 ? 85 : 30}% / .6)`; c.beginPath(); c.arc(RR() * g.w, g.sand + 14 + RR() * (g.bot - g.sand - 14), 2 + RR() * 4, 0, 7); c.fill(); } }
  else { c.font = `700 ${DF}px ${MONO}`; c.fillStyle = `rgba(${Lk.led},.35)`; for (let x = 0, i = 0; x < g.w; x += DF * 0.62 * 2, i++) c.fillText('01'[(i * 7) % 2], x, g.sand + 22 + (i % 3) * 8); }
  // bubbles
  for (const b of R.bubbles) { c.strokeStyle = 'rgba(210,240,255,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, 7); c.fill(); }
  // sparks
  c.font = `800 ${o.mini ? 30 : 13 / k}px ${UI}`;
  for (const s of R.sparks) { c.fillStyle = `hsla(${s.h} 95% ${s.float ? 78 : 72}% / ${clamp(s.life, 0, 1)})`; if (s.float) { c.shadowColor = `hsl(${s.h} 100% 60%)`; c.shadowBlur = 8; } c.fillText(s.ch, s.x, s.y); c.shadowBlur = 0; }
  // the bugs (dirty water)
  c.font = `700 ${o.mini ? 26 : 11 / k}px ${MONO}`;
  for (const b of R.bugs) { c.fillStyle = `hsla(${b.h} 90% 62% / ${0.4 + d * 0.5})`; c.fillText(Math.random() < 0.02 ? b.txt.replace(/./g, (ch) => (Math.random() < 0.3 ? '#' : ch)) : b.txt, b.x, b.y); }
  // the finger / mouse
  if (!o.mini && ptr && T === cur() && now() - ptr.t < 4000 && mode !== 'feed') { c.strokeStyle = `rgba(255,255,255,${0.35 * (1 - (now() - ptr.t) / 4000)})`; c.lineWidth = 2 / k; c.beginPath(); c.arc(ptr.x, ptr.y, 14 / k, 0, 7); c.stroke(); }
  // a water change: the water drains and comes back
  if (R.water > 0) {
    const kk = 1 - R.water / 1.8, y0 = kk < 0.5 ? g.surf + kk * 2 * (g.bot - g.surf) : g.bot - (kk - 0.5) * 2 * (g.bot - g.surf);
    const wg = c.createLinearGradient(0, y0 - 40, 0, y0 + 20); wg.addColorStop(0, 'rgba(120,230,255,0)'); wg.addColorStop(1, 'rgba(120,230,255,.45)');
    c.fillStyle = wg; c.fillRect(0, y0 - 40, g.w, 60); c.fillStyle = 'rgba(120,230,255,.1)'; c.fillRect(0, y0, g.w, g.bot - y0);
  }
  // darker toward the edges of the water
  if (g.kind === 'bowl') { const vg = c.createRadialGradient(g.cx, g.cy, g.Rin * 0.6, g.cx, g.cy, g.Rin); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,10,25,.35)'); c.fillStyle = vg; c.fillRect(0, 0, g.w, g.h); }
  else { const vg = c.createLinearGradient(g.fr, 0, g.w - g.fr, 0); vg.addColorStop(0, 'rgba(0,0,0,.28)'); vg.addColorStop(0.12, 'rgba(0,0,0,0)'); vg.addColorStop(0.88, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = vg; c.fillRect(0, 0, g.w, g.h); }
  c.restore();

  drawGlassFront(c, g, T, t, Lk);
  if (o.hover) { glassPath(c, g); c.strokeStyle = 'rgba(255,111,177,.8)'; c.lineWidth = 3 / k; c.stroke(); }
}

function drawGlassFront(c, g, T, t, Lk) {
  if (g.kind === 'bowl') {
    const hw = chord(g, g.surf);
    c.beginPath(); c.ellipse(g.cx, g.surf, hw, g.R * 0.055, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(160,225,255,.13)'; c.fill(); c.strokeStyle = 'rgba(210,245,255,.45)'; c.lineWidth = 3; c.stroke();
    glassPath(c, g); c.strokeStyle = `rgba(${Lk.glass},.5)`; c.lineWidth = g.R * 0.02; c.stroke();
    if (T.skin && T.skin !== 'classique') { c.fillStyle = Lk.frame[1]; c.beginPath(); c.ellipse(g.cx, g.foot - 6, g.R * 0.55, g.R * 0.06, 0, 0, 7); c.fill(); c.strokeStyle = Lk.frame[0]; c.lineWidth = g.R * 0.03; const rw2 = Math.sqrt(g.R * g.R - (g.top - g.cy) ** 2); c.beginPath(); c.ellipse(g.cx, g.top, rw2, g.R * 0.045, 0, 0, 7); c.stroke(); }
    const rw = Math.sqrt(g.R * g.R - (g.top - g.cy) ** 2);
    c.beginPath(); c.ellipse(g.cx, g.top, rw, g.R * 0.045, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(230,248,255,.65)'; c.lineWidth = g.R * 0.022; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = g.R * 0.05; c.beginPath(); c.arc(g.cx, g.cy, g.R * 0.86, Math.PI * 1.08, Math.PI * 1.3); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = g.R * 0.022; c.beginPath(); c.arc(g.cx, g.cy, g.R * 0.86, Math.PI * 1.36, Math.PI * 1.4); c.stroke();
    c.beginPath(); c.arc(g.cx, g.cy, g.R * 0.88, -0.48, -0.3); c.stroke();
    c.fillStyle = 'rgba(205,235,255,.12)'; c.beginPath(); c.ellipse(g.cx, (g.bot + g.foot) / 2, chord(g, g.bot) * 0.98, (g.foot - g.bot) / 2, 0, 0, Math.PI * 2); c.fill();
  } else {
    const col = Lk.frame;
    c.fillStyle = 'rgba(200,240,255,.22)'; c.fillRect(g.fr, g.surf - 3, g.w - 2 * g.fr, 6);
    c.save(); glassPath(c, g); c.clip(); c.fillStyle = 'rgba(255,255,255,.05)';
    for (const [x, w] of [[0.1, 0.07], [0.2, 0.025], [0.72, 0.05]]) { c.beginPath(); c.moveTo(g.w * x, g.h); c.lineTo(g.w * (x + w), g.h); c.lineTo(g.w * (x + w + 0.18), 0); c.lineTo(g.w * (x + 0.18), 0); c.fill(); }
    c.restore();
    // frame
    c.strokeStyle = col[0]; c.lineWidth = g.fr * 1.4; rrect(c, g.fr * 0.7, g.lid * 0.6 + g.fr * 0.7, g.w - g.fr * 1.4, g.h - g.lid * 0.6 - g.fr * 1.4, g.w * 0.01); c.stroke();
    // lid with its light
    const lg = c.createLinearGradient(0, 0, 0, g.lid); lg.addColorStop(0, col[1]); lg.addColorStop(1, col[0]);
    c.fillStyle = lg; rrect(c, -g.w * 0.01, 0, g.w * 1.02, g.lid, g.w * 0.012); c.fill();
    c.fillStyle = `rgba(${Lk.led},.95)`; c.fillRect(g.w * 0.06, g.lid - 7, g.w * 0.88, 5);
    // base
    c.fillStyle = col[0]; c.fillRect(-g.w * 0.005, g.bot, g.w * 1.01, g.h - g.bot);
    if (T.type === 'terminal') { c.font = `700 ${(g.h - g.bot) * 0.55}px ${MONO}`; c.fillStyle = `rgb(${Lk.led})`; c.fillText(`$ ./aquarium --run${Math.floor(t * 2) % 2 ? '_' : ''}`, g.w * 0.04, g.bot + (g.h - g.bot) * 0.22); }
    if (T.type === 'abysse') { c.fillStyle = `rgba(170,120,255,${0.5 + 0.3 * Math.sin(t * 2)})`; c.beginPath(); c.arc(g.w * 0.95, g.bot + (g.h - g.bot) / 2, 6, 0, 7); c.fill(); }
  }
}

// small still picture of a tank (shop, start screen)
function paintTankPreview(cv, type, skin = 'classique') {
  const F = fitCanvas(cv); if (!F) return;
  const { c, w, h, dpr } = F; c.clearRect(0, 0, w, h);
  const a = TANK_INFO[type].aspect, tw = Math.min(w * 0.86, h * 0.9 * a), k = tw / WW;
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w - tw) / 2, dpr * (h - tw / a - h * 0.03));
  drawTankWorld(c, { id: 'preview-' + type, type, skin, dirt: 0 }, 2 + (performance.now() / 1000 % 10), { k, fs: 4 / k, mini: true });
}

// ---------------------------------------------------------------- the close-up of one tank
const cv = $('#tank'), ctx = cv.getContext('2d');
const glow = document.createElement('canvas'), gctx = glow.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  W = r.width; H = r.height; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = W * DPR; cv.height = H * DPR;
}
addEventListener('resize', () => { if (view === 'aqua') resize(); if (view === 'room') resizeRoom(); });
function zoomTf(T) {
  // the tank sits on a table, centred in the free space between the top labels and the tool bar
  const a = TANK_INFO[T.type].aspect, top = W < 640 ? 100 : 60, bot = H - (W < 640 ? 74 : 80), aw = W * (W < 640 ? 0.98 : 0.86);
  const w = Math.min(aw, (bot - top) * a), h = w / a, y = top + (bot - top - h) * (W < 640 ? 0.42 : 0.6);
  return { x: (W - w) / 2, y, k: w / WW, bottom: y + h };
}
function drawBackdrop(c, w, h, t) {
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#221838'); bg.addColorStop(1, '#2f2247');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.018)'; for (let x = 0; x < w; x += 34) c.fillRect(x, 0, 14, h);
  const lamp = c.createRadialGradient(w * 0.85, h * 0.05, 0, w * 0.85, h * 0.05, Math.max(w, h) * 0.6);
  lamp.addColorStop(0, 'rgba(255,190,130,.16)'); lamp.addColorStop(1, 'rgba(255,190,130,0)');
  c.fillStyle = lamp; c.fillRect(0, 0, w, h);
}
function drawAqua(t) {
  const T = cur();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackdrop(ctx, W, H, t);
  const tf = zoomTf(T), ty = tf.bottom - 4;
  const wood = ctx.createLinearGradient(0, ty, 0, H); wood.addColorStop(0, '#7a5236'); wood.addColorStop(0.08, '#5b3b26'); wood.addColorStop(1, '#2d1d13');
  ctx.fillStyle = wood; ctx.fillRect(0, ty, W, H - ty);
  ctx.fillStyle = 'rgba(255,220,180,.25)'; ctx.fillRect(0, ty, W, 2);
  const fsScreen = clamp(fishBase(T) * tf.k / 26 * (1 + 0.08 * Math.max(0, fishIn(T).length - 3)), 5.5, 11); // coarser text when the tank is crowded, to stay smooth
  ctx.setTransform(DPR * tf.k, 0, 0, DPR * tf.k, DPR * tf.x, DPR * tf.y);
  drawTankWorld(ctx, T, t, { k: tf.k, fs: fsScreen / tf.k, glow: true, decoMode: mode === 'deco' && !chosenDeco });
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // the name of the selected fish
  const f = selected && G.fish.find((x) => x.id === selected && x.tank === T.id);
  if (f) {
    const L = liveOf(f, T), sx = tf.x + L.x * tf.k, sy = tf.y + (L.y - ext(f, fishSize(f, T))[1]) * tf.k - 16;
    ctx.font = `800 13px ${UI}`; const tw = ctx.measureText(f.name).width + 18;
    ctx.fillStyle = 'rgba(18,14,31,.8)'; rrect(ctx, sx - tw / 2, sy - 12, tw, 24, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.name, sx, sy); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  }
}
function toWorld(ev) { const r = cv.getBoundingClientRect(), tf = zoomTf(cur()); return { x: (ev.clientX - r.left - tf.x) / tf.k, y: (ev.clientY - r.top - tf.y) / tf.k }; }

function setMode(m) {
  mode = m;
  $('#b-feed').classList.toggle('on', m === 'feed');
  $('#b-eggs').classList.toggle('on', m === 'egg');
  $('#b-deco').classList.toggle('on', m === 'deco');
  $('#tray').hidden = m !== 'egg' && m !== 'deco';
  const hint = $('#hint');
  if (m === 'feed') { hint.hidden = false; hint.textContent = G.food > 0 ? 'Touche l’eau pour lâcher une granule' : 'Plus de granules : passe à l’animalerie'; }
  else if (m === 'egg' && chosenEgg) { hint.hidden = false; hint.textContent = 'Touche l’eau pour poser l’œuf'; }
  else if (m === 'deco') { hint.hidden = false; hint.textContent = chosenDeco ? 'Touche le fond pour poser la déco' : 'Choisis une déco, ou touche une déco pour la ranger'; }
  else hint.hidden = true;
  if (m === 'egg' || m === 'deco') renderTray();
}
function renderTray() {
  const tray = $('#tray');
  if (mode === 'deco') {
    if (!G.decoInv.length) { tray.innerHTML = '<span class="empty">Aucune déco en stock · achète-en à l’animalerie</span>'; return; }
    tray.innerHTML = G.decoInv.map((d) => `<button data-deco="${d.id}" class="${chosenDeco === d.id ? 'on' : ''}"><canvas data-decoc="${d.kind}"></canvas>${esc(DECOS[d.kind].name)}</button>`).join('');
    tray.querySelectorAll('[data-decoc]').forEach((c) => paintDeco(c, c.dataset.decoc));
    return;
  }
  if (!G.inv.length) { tray.innerHTML = '<span class="empty">Aucun œuf · achète-en à l’animalerie</span>'; return; }
  tray.innerHTML = G.inv.map((e) => `<button data-egg="${e.id}" class="${chosenEgg === e.id ? 'on' : ''}"><canvas data-eggc="${e.id}"></canvas>${esc(EGG_TIERS.find((x) => x.id === e.tier).name)}</button>`).join('');
  tray.querySelectorAll('[data-eggc]').forEach((c) => paintEgg(c, G.inv.find((e) => e.id === c.dataset.eggc)));
}
$('#tray').onclick = (ev) => { const d = ev.target.closest('[data-deco]'); if (d) { chosenDeco = d.dataset.deco; setMode('deco'); return; } const b = ev.target.closest('[data-egg]'); if (!b) return; chosenEgg = b.dataset.egg; setMode('egg'); };
$('#b-deco').onclick = () => { chosenDeco = null; setMode(mode === 'deco' ? null : 'deco'); };
$('#b-feed').onclick = () => setMode(mode === 'feed' ? null : 'feed');
$('#b-eggs').onclick = () => { chosenEgg = null; setMode(mode === 'egg' ? null : 'egg'); };
$('#b-water').onclick = () => {
  const T = cur(), R = rt(T); if (R.water > 0) return;
  R.water = 1.8;
  setTimeout(() => { T.dirt = 0; R.bugs = []; R.pellets = R.pellets.filter((p) => p.rest < 1); log('git clean -fd : eau changée, plus aucun bug'); save(); }, 900);
};
cv.addEventListener('pointermove', (ev) => { ptr = { ...toWorld(ev), t: now() }; });
cv.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse' && ptr) ptr.t = now() - 3000; });
cv.addEventListener('pointerdown', (ev) => {
  const T = cur(), g = geo(T.type), p = toWorld(ev);
  ptr = { ...p, t: now() };
  if (mode === 'feed') {
    if (G.food <= 0) { setMode('feed'); return; }
    const y = clamp(p.y, g.surf + 10, g.sand - 10), half = chord(g, y) - 12;
    if (Math.abs(p.x - g.cx) > g.w * 0.5 + 60) return; // missed the tank
    G.food--; rt(T).pellets.push({ x: clamp(p.x, g.cx - half, g.cx + half), y, rest: 0, seed: Math.random() * 9, ch: pick(['0', '1', '•']) });
    if (G.food === 0) { log('C’était la dernière granule · direction l’animalerie'); setMode('feed'); }
    hud(); save(); return;
  }
  if (mode === 'deco') {
    if (Math.abs(p.x - g.cx) > g.w * 0.5 + 60) return;
    if (chosenDeco) {
      if ((T.deco || []).length >= MAX_DECO) { log(`${tankName(T)} a déjà ${MAX_DECO} décos · range-en une d’abord`); return; }
      const i = G.decoInv.findIndex((d) => d.id === chosenDeco); if (i < 0) return;
      const d = G.decoInv.splice(i, 1)[0], half = Math.max(0, chord(g, g.sand) - DECOS[d.kind].w / 2 - 10);
      (T.deco = T.deco || []).push({ id: d.id, kind: d.kind, x: clamp(p.x, g.cx - half, g.cx + half) });
      log(`${DECOS[d.kind].name} installé·e dans ${tankName(T)}`);
      chosenDeco = null; setMode(G.decoInv.length ? 'deco' : null); hud(); save(); return;
    }
    const base = g.sand + 10, hit = (T.deco || []).slice().reverse().find((d) => Math.abs(p.x - d.x) < DECOS[d.kind].w / 2 + 10 && p.y > base - 250 && p.y < base + 30);
    if (hit) { T.deco = T.deco.filter((d) => d !== hit); G.decoInv.push({ id: hit.id, kind: hit.kind }); log(`${DECOS[hit.kind].name} rangé·e · tu peux la reposer ailleurs`); setMode('deco'); hud(); save(); }
    return;
  }
  if (mode === 'egg' && chosenEgg) {
    if (used(T) >= T.cap) { log(`${tankName(T)} est plein (${T.cap} places) · vends un poisson ou prends un autre aquarium`); return; }
    if (Math.abs(p.x - g.cx) > g.w * 0.5 + 60) return;
    const i = G.inv.findIndex((e) => e.id === chosenEgg); if (i < 0) return;
    const e = G.inv.splice(i, 1)[0], rar = EGG_TIERS.findIndex((tt) => tt.id === e.tier);
    const pos = { x: p.x, y: p.y }; clampIn(g, pos, 40, 40);
    G.eggs.push({ ...e, tank: T.id, x: pos.x, y: pos.y, start: now(), dur: [20, 45, 90, 150, 240][rar] * 1000 });
    log(`Œuf posé · éclosion dans ${[20, 45, 90, 150, 240][rar]} s`);
    chosenEgg = null; setMode(null); hud(); save(); return;
  }
  let best = null, bd = Infinity;
  for (const f of fishIn(T)) { const L = liveOf(f, T), S = fishSize(f, T), [hx, hy] = ext(f, S); const d = Math.hypot((L.x - p.x) / hx, (L.y - p.y) / hy); if (d < 1.1 && d < bd) { bd = d; best = f; } }
  if (best) { selected = best.id; showCard(best); } else if (selected) { selected = null; $('#card').hidden = true; }
});
function renderTankNav() {
  const T = cur(), many = G.tanks.length > 1;
  $('#tank-nav').innerHTML = `${many ? '<button data-n="-1" aria-label="Aquarium précédent">‹</button>' : ''}<span>${esc(tankName(T))}<small>${used(T)}/${T.cap}</small></span>${many ? '<button data-n="1" aria-label="Aquarium suivant">›</button>' : ''}`;
}
$('#tank-nav').onclick = (ev) => {
  const b = ev.target.closest('[data-n]'); if (!b) return;
  const i = G.tanks.indexOf(cur()); G.cur = G.tanks[(i + +b.dataset.n + G.tanks.length) % G.tanks.length].id;
  selected = null; $('#card').hidden = true; renderTankNav(); save();
};

function showCard(f) {
  const n = nextStage(f), card = $('#card'); card.hidden = false;
  card.innerHTML = `
    <h3>${esc(f.name)}</h3>
    <div class="sp">${esc(spName(f))}</div>
    <div>${tagsHtml(f)}</div>
    <div class="row"><span>Âge</span><b>${fmtAge(now() - f.born)} · ${stage(f.growth)}</b></div>
    <div class="row"><span>${n ? 'Vers ' + n.name : 'Croissance'}</span><b>${prog(n ? n.pct : 1)}</b></div>
    <div class="row"><span>Prochain stade</span><b>${n ? `dans ${n.left} granule${n.left > 1 ? 's' : ''}` : 'taille max !'}</b></div>
    <div class="row"><span>Cote</span><b style="color:var(--gold)">~${fmt(fishValue(f))} octets</b></div>
    <div class="acts">
      <button class="btn pink small" data-a="photo">Photo</button>
      <button class="btn small" data-a="sheet">Sa fiche</button>
      <button class="btn small" data-a="close">Fermer</button>
    </div>`;
  card.onclick = (ev) => {
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (a === 'photo') takePhoto(f);
    if (a === 'close') { selected = null; card.hidden = true; }
    if (a === 'sheet') { selected = null; card.hidden = true; go('fish'); setTimeout(() => document.getElementById('fiche-' + f.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }
  };
}

// ---------------------------------------------------------------- the bedroom
const rcv = $('#room'), rctx = rcv.getContext('2d');
let RW = 0, RH = 0, roomHits = [], roomHover = null;
const photoCache = new Map();
function resizeRoom() { const r = rcv.getBoundingClientRect(); if (!r.width) return; RW = r.width; RH = r.height; rcv.width = RW * DPR_R(); rcv.height = RH * DPR_R(); }
const DPR_R = () => Math.min(2, devicePixelRatio || 1);
function roomLayout() {
  const desk = RW >= 760, per = desk ? 3 : 2, total = MAX_TANKS; // every shelf is always there, empty spots get little objects
  const rows = Math.ceil(total / per);
  const x0 = desk ? RW * 0.23 : RW * 0.04, x1 = desk ? RW * 0.77 : RW * 0.96;
  const floorY = RH * (desk ? 0.8 : 0.88), dresserTop = RH * (desk ? 0.64 : 0.77), topLimit = desk ? RH * 0.1 : RH * 0.27;
  const rowH = Math.min((dresserTop - topLimit) / rows, desk ? RH * 0.42 : RH * 0.34);
  const slots = [], shelves = [];
  for (let r = 0; r < rows; r++) {
    const count = Math.min(per, total - r * per), cellW = (x1 - x0) / Math.max(count, desk ? 2 : 2), sx = (x0 + x1) / 2 - count * cellW / 2, y = dresserTop - r * rowH;
    shelves.push({ y, x0: sx - 18, x1: sx + count * cellW + 18 });
    for (let i = 0; i < count; i++) slots.push({ x: sx + i * cellW + cellW * 0.08, w: cellW * 0.84, bottom: y, hmax: Math.max(40, rowH - 44) });
  }
  return { desk, slots, shelves, floorY, dresserTop };
}
function drawRoom(t) {
  const term = roomNow().scene === 'matrix'; setRoomHint(term); if (term) return drawServerRoom(t);
  const c = rctx, dpr = DPR_R(), w = RW, h = RH; if (!w) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = roomLayout(), FY = L.floorY, vp = { x: w / 2, y: FY - (h - FY) * 1.6 };
  const FC = roomOpt('furniture').c, sky = WINDOW_LIGHT[roomNow().window] || WINDOW_LIGHT.nuit;
  // floor point helper: x at the bottom edge -> x at height y (lines run to the vanishing point)
  const toward = (xb, y) => vp.x + (xb - vp.x) * (y - vp.y) / (h - vp.y);

  // ---- wall
  drawWallStyle(c, w, FY, t);
  const cr = Math.max(8, h * 0.018); // crown moulding at the ceiling
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, w, cr); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, cr, w, 2);
  shade(c, 0, cr + 2, 0, cr + h * 0.12, 'rgba(0,0,0,.18)', 'rgba(0,0,0,0)', w);
  shade(c, 0, FY - h * 0.16, 0, FY, 'rgba(0,0,0,0)', 'rgba(0,0,0,.28)', w); // the wall gets darker near the floor
  for (const side of [0, 1]) { const g = c.createLinearGradient(side ? w : 0, 0, side ? w - w * 0.08 : w * 0.08, 0); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(side ? w - w * 0.08 : 0, 0, w * 0.08, FY); }

  // ---- window, with depth (inner reveal, sill) and curtains
  const wn = L.desk ? { x: w * 0.04, y: h * 0.13, w: w * 0.155, h: h * 0.38 } : { x: w * 0.06, y: h * 0.095, w: w * 0.36, h: h * 0.16 };
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(wn.x - 3, wn.y - 3, wn.w + 6, wn.h + 6);
  drawWindowView(c, wn, t);
  shade(c, 0, wn.y, 0, wn.y + wn.h * 0.12, 'rgba(0,0,0,.35)', 'rgba(0,0,0,0)', 0, wn); // reveal shadow at the top
  c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(wn.x + wn.w * 0.55, wn.y); c.lineTo(wn.x + wn.w * 0.75, wn.y); c.lineTo(wn.x + wn.w * 0.35, wn.y + wn.h); c.lineTo(wn.x + wn.w * 0.15, wn.y + wn.h); c.fill(); // a reflection on the glass
  c.strokeStyle = '#e4d3b8'; c.lineWidth = 6; c.strokeRect(wn.x, wn.y, wn.w, wn.h);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.strokeRect(wn.x + 3.5, wn.y + 3.5, wn.w - 7, wn.h - 7);
  c.strokeStyle = '#d8c3a5'; c.lineWidth = 4; c.beginPath(); c.moveTo(wn.x + wn.w / 2, wn.y); c.lineTo(wn.x + wn.w / 2, wn.y + wn.h); c.moveTo(wn.x, wn.y + wn.h / 2); c.lineTo(wn.x + wn.w, wn.y + wn.h / 2); c.stroke();
  // sill: a top face and a front face
  const sy = wn.y + wn.h + 3; c.fillStyle = '#efe2cc'; c.beginPath(); c.moveTo(wn.x - 12, sy); c.lineTo(wn.x + wn.w + 12, sy); c.lineTo(wn.x + wn.w + 18, sy + 6); c.lineTo(wn.x - 18, sy + 6); c.fill();
  c.fillStyle = '#b89c78'; c.fillRect(wn.x - 18, sy + 6, wn.w + 36, 6); shade(c, 0, sy + 12, 0, sy + 30, 'rgba(0,0,0,.25)', 'rgba(0,0,0,0)', 0, { x: wn.x - 18, w: wn.w + 36 });
  for (const side of [0, 1]) {
    const cx0 = side ? wn.x + wn.w + 4 : wn.x - 4, dir = side ? -1 : 1, cwid = wn.w * 0.28, sway = Math.sin(t * 0.6 + side) * 3;
    const cg = c.createLinearGradient(cx0 - dir * 6, 0, cx0 + dir * cwid, 0);
    for (let k = 0; k <= 6; k++) cg.addColorStop(k / 6, k % 2 ? '#d0609a' : '#a8426f'); // folds
    c.fillStyle = cg; c.beginPath(); c.moveTo(cx0 - dir * 6, wn.y - 14);
    c.lineTo(cx0 + dir * cwid, wn.y - 14); c.quadraticCurveTo(cx0 + dir * cwid * 0.35, wn.y + wn.h * 0.5, cx0 + dir * cwid * 0.6 + sway, wn.y + wn.h + 22); c.lineTo(cx0 - dir * 6, wn.y + wn.h + 22); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(side ? cx0 - 6 : cx0 - dir * 6 - 6, wn.y - 14, 6, wn.h + 36); // curtain shadow on the wall
  }
  c.fillStyle = '#6e5038'; rrect(c, wn.x - 26, wn.y - 20, wn.w + 52, 6, 3); c.fill();
  for (const x of [wn.x - 28, wn.x + wn.w + 22]) { c.fillStyle = '#8f6a4c'; c.beginPath(); c.arc(x + 3, wn.y - 17, 5, 0, 7); c.fill(); }

  // ---- cork board, hung a bit off the wall
  const cb = L.desk ? { x: w * 0.8, y: h * 0.14, w: w * 0.165, h: h * 0.34 } : { x: w * 0.55, y: h * 0.09, w: w * 0.4, h: h * 0.17 };
  c.fillStyle = 'rgba(0,0,0,.3)'; rrect(c, cb.x - 3, cb.y + 2, cb.w + 20, cb.h + 20, 8); c.fill();
  c.fillStyle = '#5b3d26'; rrect(c, cb.x - 7, cb.y - 7, cb.w + 14, cb.h + 14, 6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(cb.x - 7, cb.y - 7, cb.w + 14, 2);
  const cork = c.createLinearGradient(cb.x, cb.y, cb.x + cb.w, cb.y + cb.h); cork.addColorStop(0, '#c08d57'); cork.addColorStop(1, '#a5774a'); c.fillStyle = cork; c.fillRect(cb.x, cb.y, cb.w, cb.h);
  shade(c, 0, cb.y, 0, cb.y + 10, 'rgba(0,0,0,.3)', 'rgba(0,0,0,0)', 0, cb);
  const RC = srand(7); c.fillStyle = 'rgba(80,45,20,.25)'; for (let i = 0; i < 90; i++) c.fillRect(cb.x + RC() * cb.w, cb.y + RC() * cb.h, 2, 2);
  const ph = [...G.wall].reverse().slice(0, L.desk ? 4 : 3), cols = L.desk ? 2 : 3, pw = cb.w / cols * 0.78, phh = pw * 1.15;
  ph.forEach((p, i) => {
    const px = cb.x + (i % cols + 0.5) * cb.w / cols, py = cb.y + (Math.floor(i / cols) + 0.5) * cb.h / Math.ceil(ph.length / cols || 1);
    c.save(); c.translate(px, py); c.rotate(((i * 37) % 9 - 4) * 0.02);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-pw / 2 + 4, -phh / 2 + 5, pw, phh);
    c.fillStyle = '#f6f1e7'; c.fillRect(-pw / 2, -phh / 2, pw, phh);
    const key = p.id + p.date; let img = photoCache.get(key);
    if (!img) { img = document.createElement('canvas'); img.width = 90; img.height = 70; paintFish(img, p, { font: 5 }); photoCache.set(key, img); }
    c.drawImage(img, -pw / 2 + pw * 0.08, -phh / 2 + pw * 0.08, pw * 0.84, pw * 0.7);
    c.fillStyle = '#2a2633'; c.font = `700 ${Math.max(8, pw * 0.13)}px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(p.name.slice(0, 10), 0, phh / 2 - pw * 0.17, pw * 0.9); c.textAlign = 'left';
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(1.5, -phh / 2 + 5, 4, 0, 7); c.fill();
    const pin = c.createRadialGradient(-1, -phh / 2 + 2, 0.5, 0, -phh / 2 + 3, 5); pin.addColorStop(0, '#ffb3d4'); pin.addColorStop(1, '#c43a78'); c.fillStyle = pin; c.beginPath(); c.arc(0, -phh / 2 + 3, 4.5, 0, 7); c.fill();
    c.restore();
  });
  if (!ph.length) { c.fillStyle = 'rgba(60,30,10,.6)'; c.font = `700 ${L.desk ? 13 : 11}px ${UI}`; c.textAlign = 'center'; c.fillText('tes photos ici', cb.x + cb.w / 2, cb.y + cb.h / 2); c.textAlign = 'left'; }

  // ---- fairy lights: the wire, then each bulb lights the wall around it
  if (roomOpt('lights').hues) {
    const ly = (x) => cr + 10 + Math.sin((x / w) * Math.PI * 3) * 10 + 8;
    c.strokeStyle = 'rgba(20,16,28,.85)'; c.lineWidth = 1.5; c.beginPath();
    for (let x = 0; x <= w; x += 10) x ? c.lineTo(x, ly(x)) : c.moveTo(x, ly(x)); c.stroke();
    for (let x = 14, i = 0; x < w; x += 38, i++) {
      const y = ly(x) + 4, hue = lightHue(i, t), a = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.7);
      const lg = c.createRadialGradient(x, y + 8, 0, x, y + 8, 34); lg.addColorStop(0, `hsla(${hue} 100% 70% / ${0.22 * a})`); lg.addColorStop(1, `hsla(${hue} 100% 70% / 0)`);
      c.fillStyle = lg; c.fillRect(x - 34, y - 26, 68, 68);
      c.fillStyle = `hsl(${hue} 100% ${68 + a * 17}%)`; c.beginPath(); c.ellipse(x, y, 3, 4.5, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 1, y - 1.5, 1, 0, 7); c.fill();
    }
  }

  // ---- floor in perspective
  drawFloor3D(c, w, h, FY, vp, toward, t);
  // skirting board: a top edge and a front face
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, FY - 10, w, 10); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, FY - 10, w, 2);
  shade(c, 0, FY, 0, FY + (h - FY) * 0.25, 'rgba(0,0,0,.35)', 'rgba(0,0,0,0)', w); // contact shadow where the floor meets the wall
  // light falling from the window onto the floor, with dust in the beam
  const beamTop = [wn.x, wn.x + wn.w], beamBot = [wn.x + wn.w * 0.9, wn.x + wn.w * 2.6];
  const bg = c.createLinearGradient(0, wn.y, 0, h); bg.addColorStop(0, `rgba(${sky},.0)`); bg.addColorStop(0.5, `rgba(${sky},.07)`); bg.addColorStop(1, `rgba(${sky},.02)`);
  c.fillStyle = bg; c.beginPath(); c.moveTo(beamTop[0], wn.y + wn.h); c.lineTo(beamTop[1], wn.y + wn.h); c.lineTo(beamBot[1], h); c.lineTo(beamBot[0], h); c.fill();
  const pool = c.createRadialGradient((beamBot[0] + beamBot[1]) / 2, FY + (h - FY) * 0.55, 0, (beamBot[0] + beamBot[1]) / 2, FY + (h - FY) * 0.55, wn.w * 1.2);
  pool.addColorStop(0, `rgba(${sky},.16)`); pool.addColorStop(1, `rgba(${sky},0)`); c.fillStyle = pool; c.fillRect(0, FY, w, h - FY);
  for (let i = 0; i < 16; i++) { const k = (hash(i, 3) + t * 0.02 * (0.5 + hash(i, 4))) % 1, y = wn.y + wn.h + (h - wn.y - wn.h) * k, l = beamTop[0] + (beamBot[0] - beamTop[0]) * k, r = beamTop[1] + (beamBot[1] - beamTop[1]) * k, x = l + (r - l) * hash(i, 5) + Math.sin(t + i) * 4; c.fillStyle = `rgba(${sky},${0.25 + 0.25 * Math.sin(t * 2 + i)})`; c.fillRect(x, y, 1.5, 1.5); }
  // rug in perspective, with a border and fringes
  const rugc = rugColor(t);
  if (rugc) {
    const rx = w * 0.3, ry = (h - FY) * 0.3, rcy = FY + (h - FY) * 0.58;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(w / 2, rcy + 4, rx, ry, 0, 0, 7); c.fill();
    c.fillStyle = rugc.replace(/[\d.]+\)$/, '.55)'); c.beginPath(); c.ellipse(w / 2, rcy, rx, ry, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, rcy, rx * 0.86, ry * 0.8, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2; c.beginPath(); c.ellipse(w / 2, rcy, rx * 0.6, ry * 0.52, 0, 0, 7); c.stroke();
  }

  // ---- a plant in a pot (desktop)
  if (L.desk) {
    const px = w * 0.9, py = FY + (h - FY) * 0.18, pr = 24;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(px + 8, py + 2, pr * 1.4, 7, 0, 0, 7); c.fill();
    const pg = c.createLinearGradient(px - pr, 0, px + pr, 0); pg.addColorStop(0, '#9c4b2e'); pg.addColorStop(0.35, '#d97b52'); pg.addColorStop(1, '#7d3a22');
    c.fillStyle = pg; c.beginPath(); c.moveTo(px - pr, py - 52); c.lineTo(px + pr, py - 52); c.lineTo(px + pr * 0.75, py); c.lineTo(px - pr * 0.75, py); c.fill();
    c.fillStyle = '#b8603d'; c.beginPath(); c.ellipse(px, py - 52, pr + 3, 6, 0, 0, 7); c.fill(); c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(px, py - 52, pr - 2, 4, 0, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.27 + Math.sin(t * 0.8 + i) * 0.03, len = 100 + (i % 3) * 18;
      const ex = px + Math.cos(a) * len * 0.62, ey = py - 52 + Math.sin(a) * len;
      const lg = c.createLinearGradient(px, py - 52, ex, ey); lg.addColorStop(0, `hsl(${125 + i * 4} 40% 22%)`); lg.addColorStop(1, `hsl(${115 + i * 6} 50% ${38 + i * 2}%)`);
      c.strokeStyle = lg; c.lineWidth = 8 - (i % 3); c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py - 52); c.quadraticCurveTo(px + Math.cos(a) * 30, py - 52 + Math.sin(a) * 60, ex, ey); c.stroke();
    }
    c.lineCap = 'butt';
  }

  // ---- furniture: a dresser with a top face and bevelled drawers, shelves with depth
  L.shelves.forEach((s, r) => {
    const W2 = s.x1 - s.x0;
    if (r === 0) {
      const dd = Math.max(10, (h - FY) * 0.14), bot = FY + dd; // the dresser stands a bit forward of the wall
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(s.x0 - 4, bot); c.lineTo(s.x1 + 4, bot); c.lineTo(toward(s.x1 + 40, h) , bot + dd * 1.4); c.lineTo(toward(s.x0 - 40, h), bot + dd * 1.4); c.fill(); // shadow on the floor
      const fg = c.createLinearGradient(0, s.y, 0, bot); fg.addColorStop(0, FC[0]); fg.addColorStop(1, FC[1]);
      c.fillStyle = fg; c.fillRect(s.x0, s.y + 6, W2, bot - s.y - 6);
      // the top: back edge is further away, so a little narrower and higher
      const f = 0.07, back = s.y + (vp.y - s.y) * f, bl = s.x0 - 10 + (vp.x - s.x0 + 10) * f, br = s.x1 + 10 + (vp.x - s.x1 - 10) * f;
      const tg = c.createLinearGradient(0, back, 0, s.y); tg.addColorStop(0, FC[1]); tg.addColorStop(1, FC[2]);
      c.fillStyle = tg; c.beginPath(); c.moveTo(s.x0 - 10, s.y); c.lineTo(s.x1 + 10, s.y); c.lineTo(br, back); c.lineTo(bl, back); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(s.x0 - 10, s.y - 1, W2 + 20, 2);
      const edge = c.createLinearGradient(0, s.y, 0, s.y + 10); edge.addColorStop(0, FC[2]); edge.addColorStop(1, FC[1]); c.fillStyle = edge; c.fillRect(s.x0 - 10, s.y, W2 + 20, 9);
      shade(c, 0, s.y + 9, 0, s.y + 22, 'rgba(0,0,0,.3)', 'rgba(0,0,0,0)', 0, { x: s.x0, w: W2 });
      const n = Math.max(2, Math.round(W2 / 180)), dw = (W2 - 24) / n, dh = bot - s.y - 34;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const dx = s.x0 + 12 + i * dw + 4, dy = s.y + 20 + j * (dh * 0.5 + 4), ddw = dw - 8, ddh = dh * 0.46;
        c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(dx, dy, ddw, ddh);
        c.fillStyle = FC[0]; c.fillRect(dx + 2, dy + 2, ddw - 4, ddh - 4);
        c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(dx + 2, dy + 2, ddw - 4, 2); c.fillRect(dx + 2, dy + 2, 2, ddh - 4);
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(dx + 2, dy + ddh - 4, ddw - 4, 2);
        const kx = dx + ddw / 2, ky = dy + ddh / 2, kg = c.createRadialGradient(kx - 1.5, ky - 1.5, 0.5, kx, ky, 5); kg.addColorStop(0, '#fff6dd'); kg.addColorStop(1, FC[3]);
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(kx + 1, ky + 2, 4.5, 0, 7); c.fill(); c.fillStyle = kg; c.beginPath(); c.arc(kx, ky, 4.5, 0, 7); c.fill();
      }
      for (const fx of [s.x0 + 8, s.x1 - 22]) { c.fillStyle = FC[1]; c.fillRect(fx, bot - 2, 14, 6); }
    } else {
      // a floating shelf: shadow on the wall, top face, front edge
      shade(c, 0, s.y + 12, 0, s.y + 46, 'rgba(0,0,0,.35)', 'rgba(0,0,0,0)', 0, { x: s.x0 + 6, w: W2 - 12 });
      c.fillStyle = FC[2]; c.beginPath(); c.moveTo(s.x0, s.y); c.lineTo(s.x1, s.y); c.lineTo(s.x1 - 6, s.y - 8); c.lineTo(s.x0 + 6, s.y - 8); c.fill();
      const eg = c.createLinearGradient(0, s.y, 0, s.y + 12); eg.addColorStop(0, FC[0]); eg.addColorStop(1, FC[1]); c.fillStyle = eg; c.fillRect(s.x0, s.y, W2, 12);
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(s.x0, s.y, W2, 1.5);
      for (const bx of [s.x0 + 30, s.x1 - 40]) { c.fillStyle = FC[1]; c.beginPath(); c.moveTo(bx, s.y + 12); c.lineTo(bx + 10, s.y + 12); c.lineTo(bx + 10, s.y + 44); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(bx + 10, s.y + 12, 3, 32); }
    }
  });

  // ---- the tanks: they light the wall behind them and cast a shadow on what they stand on
  roomHits = [];
  L.slots.forEach((s, i) => {
    const T = G.tanks[i];
    if (!T && i > G.tanks.length) { shelfProp(c, s, i, t, FC); return; }
    if (!T) {
      const bw = s.w * 0.7, bh = Math.min(s.hmax * 0.7, bw), bx = s.x + (s.w - bw) / 2, by = s.bottom - bh - 4;
      c.setLineDash([6, 6]); c.strokeStyle = roomHover === 'add' ? 'rgba(255,111,177,.9)' : 'rgba(255,255,255,.28)'; c.lineWidth = 2; rrect(c, bx, by, bw, bh, 10); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `700 ${Math.min(30, bw * 0.2)}px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', bx + bw / 2, by + bh / 2 - 8);
      c.font = `600 ${L.desk ? 12 : 11}px ${UI}`; c.fillText('nouvel aquarium', bx + bw / 2, by + bh / 2 + 16); c.textAlign = 'left'; c.textBaseline = 'top';
      roomHits.push({ x: bx, y: by, w: bw, h: bh, id: 'add' }); return;
    }
    const a = TANK_INFO[T.type].aspect, tw = Math.min(s.w, s.hmax * a), th = tw / a, tx = s.x + (s.w - tw) / 2, ty = s.bottom - th + 2, k = tw / WW;
    const wc = look(T).water[0], glow = c.createRadialGradient(tx + tw / 2, ty + th * 0.45, tw * 0.2, tx + tw / 2, ty + th * 0.45, tw * 0.95);
    glow.addColorStop(0, `rgba(${wc.join(',')},${0.32 * (1 - T.dirt / 140)})`); glow.addColorStop(1, `rgba(${wc.join(',')},0)`);
    c.fillStyle = glow; c.fillRect(tx - tw, ty - th, tw * 3, th * 2.2);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(tx + tw / 2, s.bottom - 1, tw * 0.52, 5, 0, 0, 7); c.fill();
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
    drawTankWorld(c, T, t, { k, fs: 3.4 / k, mini: true, hover: roomHover === T.id });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // a little of the water light spills onto the furniture in front
    const spill = c.createLinearGradient(0, s.bottom, 0, s.bottom + 14); spill.addColorStop(0, `rgba(${wc.join(',')},.35)`); spill.addColorStop(1, `rgba(${wc.join(',')},0)`);
    c.fillStyle = spill; c.fillRect(tx + tw * 0.1, s.bottom, tw * 0.8, 14);
    roomHits.push({ x: tx, y: ty, w: tw, h: th, id: T.id });
    const label = `${tankName(T)} · ${fishIn(T).length} poisson${fishIn(T).length > 1 ? 's' : ''}`, warn = T.dirt > 60;
    c.font = `600 ${L.desk ? 12 : 11}px ${UI}`; const lw = c.measureText(label).width + 20, lx = tx + tw / 2 - lw / 2, lyy = ty - 26;
    c.fillStyle = 'rgba(15,17,21,.78)'; rrect(c, lx, lyy, lw, 20, 6); c.fill();
    c.fillStyle = '#e8ebf0'; c.textBaseline = 'middle'; c.fillText(label, lx + 10, lyy + 10);
    if (warn) { const ww = c.measureText('eau sale !').width + 16; c.fillStyle = '#ff6b7a'; rrect(c, tx + tw / 2 - ww / 2, ty + th * 0.4, ww, 20, 6); c.fill(); c.fillStyle = '#fff'; c.fillText('eau sale !', tx + tw / 2 - ww / 2 + 8, ty + th * 0.4 + 10); }
    else if (eggsIn(T).length) { const tx2 = 'œuf en train de couver', ww = c.measureText(tx2).width + 16; c.fillStyle = 'rgba(255,209,102,.92)'; rrect(c, tx + tw / 2 - ww / 2, ty + th + 6, ww, 20, 6); c.fill(); c.fillStyle = '#2b1806'; c.fillText(tx2, tx + tw / 2 - ww / 2 + 8, ty + th + 16); }
    c.textBaseline = 'top';
  });

  // ---- light: warm from the ceiling, darker corners
  const lamp = c.createRadialGradient(w * 0.5, h * 0.05, 0, w * 0.5, h * 0.05, Math.max(w, h) * 0.75); lamp.addColorStop(0, 'rgba(255,205,150,.10)'); lamp.addColorStop(0.6, 'rgba(0,0,0,0)'); lamp.addColorStop(1, 'rgba(0,0,0,.35)');
  c.fillStyle = lamp; c.fillRect(0, 0, w, h);
}
// little things on the empty shelf spots so the room doesn't look bare
function shelfProp(c, s, i, t, FC) {
  const cx = s.x + s.w / 2, b = s.bottom, u = Math.min(s.w, s.hmax) / 100, kind = (i * 7 + 3) % 5;
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx, b - 1, 34 * u, 4, 0, 0, 7); c.fill();
  if (kind === 0) { // a stack of books and a small one leaning
    [['#5b7fbf', 60, 12], ['#c96b6b', 52, 10], ['#e3b04b', 56, 11], ['#6aa57a', 48, 9]].forEach(([col, bw, bh], k) => {
      const y = b - (k + 1) * bh * u - k; c.fillStyle = col; c.fillRect(cx - bw * u / 2 + (k % 2) * 4, y, bw * u, bh * u);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(cx - bw * u / 2 + (k % 2) * 4 + 3, y + 2, bw * u - 6, 1.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(cx + bw * u / 2 + (k % 2) * 4 - 4, y, 4, bh * u);
    });
    c.save(); c.translate(cx + 40 * u, b); c.rotate(-0.25); c.fillStyle = '#9b6bc9'; c.fillRect(-5 * u, -46 * u, 10 * u, 46 * u); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-5 * u, -40 * u, 10 * u, 2); c.restore();
  } else if (kind === 1) { // a little cactus
    const pg = c.createLinearGradient(cx - 14 * u, 0, cx + 14 * u, 0); pg.addColorStop(0, '#b0573a'); pg.addColorStop(0.4, '#dd8a62'); pg.addColorStop(1, '#8f4029');
    c.fillStyle = '#3f8f5a'; rrect(c, cx - 7 * u, b - 52 * u, 14 * u, 38 * u, 7 * u); c.fill(); rrect(c, cx + 5 * u, b - 40 * u, 10 * u, 6 * u, 3 * u); c.fill(); rrect(c, cx + 10 * u, b - 48 * u, 6 * u, 14 * u, 3 * u); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(cx - 4 * u, b - 48 * u, 2, 30 * u);
    c.fillStyle = '#ff7fb6'; c.beginPath(); c.arc(cx, b - 53 * u, 3.5 * u, 0, 7); c.fill();
    c.fillStyle = pg; c.beginPath(); c.moveTo(cx - 15 * u, b - 18 * u); c.lineTo(cx + 15 * u, b - 18 * u); c.lineTo(cx + 11 * u, b); c.lineTo(cx - 11 * u, b); c.fill();
  } else if (kind === 2) { // a candle in a jar, flickering
    c.fillStyle = 'rgba(220,235,255,.22)'; rrect(c, cx - 14 * u, b - 30 * u, 28 * u, 30 * u, 4 * u); c.fill();
    c.fillStyle = '#f2e6d4'; c.fillRect(cx - 11 * u, b - 18 * u, 22 * u, 17 * u);
    const fl = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06, g = c.createRadialGradient(cx, b - 26 * u, 0, cx, b - 26 * u, 40 * u); g.addColorStop(0, 'rgba(255,190,90,.35)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.fillRect(cx - 40 * u, b - 66 * u, 80 * u, 80 * u);
    c.fillStyle = '#ffd27a'; c.beginPath(); c.ellipse(cx, b - 24 * u, 3 * u, 6 * u * fl, 0, 0, 7); c.fill(); c.fillStyle = '#fff6dc'; c.beginPath(); c.ellipse(cx, b - 23 * u, 1.4 * u, 3 * u * fl, 0, 0, 7); c.fill();
  } else if (kind === 3) { // a framed ASCII fish picture
    c.fillStyle = FC[1]; c.fillRect(cx - 26 * u, b - 46 * u, 52 * u, 44 * u); c.fillStyle = '#0f1a2a'; c.fillRect(cx - 21 * u, b - 41 * u, 42 * u, 34 * u);
    c.fillStyle = '#ff6fb1'; c.font = `700 ${9 * u}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('><(((º>', cx, b - 24 * u); c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(cx - 21 * u, b - 41 * u); c.lineTo(cx, b - 41 * u); c.lineTo(cx - 21 * u, b - 20 * u); c.fill();
  } else { // a lava lamp
    c.fillStyle = '#2a2f38'; c.beginPath(); c.moveTo(cx - 12 * u, b); c.lineTo(cx + 12 * u, b); c.lineTo(cx + 7 * u, b - 14 * u); c.lineTo(cx - 7 * u, b - 14 * u); c.fill();
    c.fillStyle = 'rgba(255,111,177,.35)'; c.beginPath(); c.moveTo(cx - 7 * u, b - 14 * u); c.lineTo(cx + 7 * u, b - 14 * u); c.lineTo(cx + 4 * u, b - 62 * u); c.lineTo(cx - 4 * u, b - 62 * u); c.fill();
    for (let k = 0; k < 3; k++) { const y = b - 18 * u - ((t * 6 + k * 15) % 40) * u; c.fillStyle = '#ffb3d4'; c.beginPath(); c.arc(cx + Math.sin(t + k) * 2 * u, y, (3 + k) * u * 0.8, 0, 7); c.fill(); }
    c.fillStyle = '#2a2f38'; c.fillRect(cx - 4 * u, b - 66 * u, 8 * u, 5 * u);
    const g = c.createRadialGradient(cx, b - 38 * u, 0, cx, b - 38 * u, 40 * u); g.addColorStop(0, 'rgba(255,111,177,.18)'); g.addColorStop(1, 'rgba(255,111,177,0)'); c.fillStyle = g; c.fillRect(cx - 40 * u, b - 78 * u, 80 * u, 80 * u);
  }
}
// light colour coming through the window for each view
const WINDOW_LIGHT = { nuit: '170,190,255', jour: '255,244,214', coucher: '255,170,120', pluie: '170,190,215', ville: '255,205,140', aurore: '130,255,200', espace: '210,175,255' };
// a vertical gradient band (shadows, ambient occlusion); limit to a box when given
function shade(c, x0, y0, x1, y1, a, b, fullW, box) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g;
  if (box) c.fillRect(box.x, y0, box.w, y1 - y0); else c.fillRect(0, y0, fullW, y1 - y0);
}
// the floor seen from above at an angle: boards or tiles run towards the vanishing point
function drawFloor3D(c, w, h, FY, vp, toward, t) {
  const o = roomOpt('floor');
  const g = c.createLinearGradient(0, FY, 0, h); g.addColorStop(0, o.c[1]); g.addColorStop(1, o.c[0]);
  c.fillStyle = g; c.fillRect(0, FY, w, h - FY);
  const depth = (z) => vp.y + (h - vp.y) / z; // z = 1 at the bottom edge, bigger = further away
  const span = w * 3, step = o.pat === 'checker' ? w / 7 : w / 11, xs = [];
  for (let x = vp.x - span; x <= vp.x + span; x += step) xs.push(x);
  if (o.pat === 'checker') {
    for (let i = 0; i < xs.length - 1; i++) for (let z = 1, j = 0; ; z *= 1.32, j++) {
      const y0 = depth(z), y1 = depth(z * 1.32); if (y0 < FY) break;
      if ((i + j) % 2) continue;
      const ya = Math.max(FY, y1);
      c.fillStyle = 'rgba(30,24,44,.55)'; c.beginPath(); c.moveTo(toward(xs[i], y0), y0); c.lineTo(toward(xs[i + 1], y0), y0); c.lineTo(toward(xs[i + 1], ya), ya); c.lineTo(toward(xs[i], ya), ya); c.fill();
    }
  } else if (o.pat === 'planks') {
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1;
    for (const x of xs) { c.beginPath(); c.moveTo(toward(x, FY), FY); c.lineTo(x, h); c.stroke(); }
    for (let i = 0; i < xs.length - 1; i++) for (let z = 1 + (i % 3) * 0.33; ; z += 1) {
      const y = depth(z); if (y < FY) break;
      c.beginPath(); c.moveTo(toward(xs[i], y), y); c.lineTo(toward(xs[i + 1], y), y); c.stroke();
    }
    // grain: alternate boards slightly lighter
    for (let i = 0; i < xs.length - 1; i += 2) { c.fillStyle = 'rgba(255,255,255,.025)'; c.beginPath(); c.moveTo(toward(xs[i], FY), FY); c.lineTo(toward(xs[i + 1], FY), FY); c.lineTo(xs[i + 1], h); c.lineTo(xs[i], h); c.fill(); }
  } else {
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.015 + hash(i, 9) * 0.02})`; const x = hash(i, 1) * w, y = FY + hash(i, 2) * (h - FY); c.fillRect(x, y, 2 + hash(i, 3) * 3, 1); }
  }
  // a soft shine on the floor
  const sh = c.createRadialGradient(w / 2, FY + (h - FY) * 0.4, 0, w / 2, FY + (h - FY) * 0.4, w * 0.45); sh.addColorStop(0, 'rgba(255,240,220,.07)'); sh.addColorStop(1, 'rgba(255,240,220,0)');
  c.fillStyle = sh; c.fillRect(0, FY, w, h - FY);
}
function roomHit(ev) { const r = rcv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; return roomHits.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y - 28 && y <= b.y + b.h); }
rcv.addEventListener('pointermove', (ev) => { const h = roomHit(ev); roomHover = h ? h.id : null; rcv.style.cursor = h ? 'pointer' : ''; });
rcv.addEventListener('pointerleave', () => { roomHover = null; });
rcv.addEventListener('click', (ev) => {
  const h = roomHit(ev); if (!h) return;
  if (h.id === 'add') return addTankModal();
  G.cur = h.id; save(); go('aqua');
});

// ---------------------------------------------------------------- modal
function openModal(html) { $('#modal-box').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; $('#modal-box').innerHTML = ''; if (nameQueue.length) setTimeout(nextName, 250); }
function confirmBox(title, text, okLabel, onOk) {
  openModal(`<h3>${title}</h3><p>${text}</p><div class="acts"><button class="btn" id="m-x">Annuler</button><button class="btn pink" id="m-ok">${okLabel}</button></div>`);
  $('#m-x').onclick = closeModal; $('#m-ok').onclick = () => { closeModal(); onOk(); };
}

// ---------------------------------------------------------------- pages
function hud() {
  $('#st-oct').textContent = fmt(G.octets);
  $('#st-food').textContent = G.food;
  const w = Math.round(100 - cur().dirt), st = $('#st-water');
  st.textContent = w + '%'; st.style.color = w < 25 ? 'var(--red)' : w < 50 ? 'var(--gold)' : '';
  $('#food-n').textContent = G.food; $('#egg-n').textContent = G.inv.length; $('#deco-n').textContent = G.decoInv.length;
}
function dotTab(v) { const b = $(`#tabs [data-v="${v}"]`); if (b && !b.classList.contains('on') && !b.querySelector('.dot')) b.insertAdjacentHTML('beforeend', '<i class="dot"></i>'); }

function renderFiches() {
  const el = $('#v-fish'), many = G.tanks.length > 1;
  const eggs = G.eggs.map((e) => `<div class="item egg-row"><canvas class="egg" data-eggc="${e.id}"></canvas><div><div class="name">${esc(e.name)}</div><div class="meta">dans ${esc(tankName(tankById(e.tank)))} · éclosion dans <span data-eggt="${e.id}">${Math.max(0, Math.ceil((e.start + e.dur - now()) / 1000))}</span> s</div></div></div>`).join('');
  el.innerHTML = `
    <div>
      <h2>Mes poissons</h2>
      <p class="sub">${G.fish.length} poisson${G.fish.length > 1 ? 's' : ''} dans ${G.tanks.length} aquarium${G.tanks.length > 1 ? 's' : ''}${G.eggs.length ? ` · ${G.eggs.length} œuf${G.eggs.length > 1 ? 's' : ''} en train de couver` : ''}</p>
      ${eggs ? `<div class="grid">${eggs}</div>` : ''}
      <div class="sheets">${G.fish.map((f) => {
        const n = nextStage(f), ph = G.wall.find((w) => w.id === f.id), grown = ph && stageIdx(f.growth) > stageIdx(ph.growth), T = tankById(f.tank);
        return `
        <article class="sheet" id="fiche-${f.id}">
          <canvas data-paint="${f.id}"></canvas>
          <div class="sheet-body">
            <div class="name big">${esc(f.name)}</div>
            <div class="sp">${esc(spName(f))}</div>
            <div>${tagsHtml(f)}</div>
            <dl>
              <dt>Âge</dt><dd>${fmtAge(now() - f.born)}</dd>
              <dt>Stade</dt><dd>${stage(f.growth)}</dd>
              <dt>${n ? 'Vers ' + n.name : 'Croissance'}</dt><dd>${prog(n ? n.pct : 1)}</dd>
              <dt>Prochain stade</dt><dd>${n ? `encore <b>${n.left}</b> granule${n.left > 1 ? 's' : ''}${T.dirt > 70 ? ' (le double si l’eau reste sale)' : ''}` : 'taille maximale atteinte'}</dd>
              <dt>Granules</dt><dd>${f.fed || 0} mangées</dd>
              <dt>Cote</dt><dd style="color:var(--gold)">~${fmt(fishValue(f))} octets</dd>
              <dt>Aquarium</dt><dd>${many ? `<select data-move="${f.id}">${G.tanks.map((x) => `<option value="${x.id}" ${x.id === f.tank ? 'selected' : ''} ${x.id !== f.tank && used(x) >= x.cap ? 'disabled' : ''}>${esc(tankName(x))} (${used(x)}/${x.cap})</option>`).join('')}</select>` : esc(tankName(T))}</dd>
              <dt>Photo</dt><dd>${ph ? `prise au stade ${stage(ph.growth)}, le ${new Date(ph.date).toLocaleDateString('fr-FR')}` : 'pas encore de photo'}${grown ? ' · <b style="color:var(--pink)">il a grandi depuis !</b>' : ''}</dd>
            </dl>
            <div class="acts"><button class="btn ${grown || !ph ? 'pink' : ''}" data-photo="${f.id}">${ph ? 'Refaire la photo' : 'Prendre en photo'}</button></div>
          </div>
        </article>`; }).join('') || '<p class="sub">Aucun poisson pour l’instant. Pose un œuf dans un aquarium !</p>'}</div>
    </div>`;
  paintAll('#v-fish', (id) => G.fish.find((f) => f.id === id));
  el.querySelectorAll('[data-eggc]').forEach((c) => paintEgg(c, G.eggs.find((e) => e.id === c.dataset.eggc)));
}
$('#room-wall').onclick = (ev) => {
  const c = ev.target.closest('[data-rcat]'); if (c) { roomCat = c.dataset.rcat; renderRoom(); return; }
  const b = ev.target.closest('[data-ropt]'); if (!b || b.disabled) return;
  const id = b.dataset.ropt, o = ROOM_OPTS[roomCat].opts[id], key = roomCat + ':' + id;
  if (o.price && !G.owned.includes(key)) { if (G.octets < o.price) return; G.octets -= o.price; G.owned.push(key); log(`Acheté pour ta chambre : ${o.name}`); }
  G.room[roomCat] = id; save(); hud(); renderRoom(); if (roomCat === 'scene') HINT_MODE = null;
  $('#v-room').scrollTo({ top: 0, behavior: 'smooth' });
};
$('#v-fish').onclick = (ev) => {
  const p = ev.target.closest('[data-photo]');
  if (p) { const f = G.fish.find((x) => x.id === p.dataset.photo); if (f) { takePhoto(f); renderFiches(); } }
};
$('#v-fish').addEventListener('change', (ev) => {
  const s = ev.target.closest('[data-move]'); if (!s) return;
  const f = G.fish.find((x) => x.id === s.dataset.move), T = tankById(s.value);
  if (!f || !T || used(T) >= T.cap) return;
  f.tank = T.id; live.delete(f.id); log(`${f.name} déménage dans ${tankName(T)}`); save(); renderFiches();
});

let shopTank = null;
const styleTank = () => tankById(shopTank) || cur();
function renderShop() {
  if (!G.shop || now() > G.shop.until) G.shop = makeShop();
  const mins = Math.max(0, Math.ceil((G.shop.until - now()) / 60e3));
  const odds = (t) => Object.entries(EGG_TIERS.find((e) => e.id === t).drop).map(([k, v]) => `${RARITIES[k].name} ${v}%`).join(' · ');
  const T = cur(), upPrice = 300 * Math.pow(2, (T.cap - TANKS[T.type].cap) / 2), full = G.tanks.length >= MAX_TANKS;
  $('#v-shop').innerHTML = `
    <div>
      <h2>Œufs du jour</h2>
      <p class="sub">Nouveaux œufs dans ${mins} min · la couleur de l’œuf donne un indice sur le poisson</p>
      <div class="grid">${G.shop.eggs.map((e) => { const E = EGG_TIERS.find((x) => x.id === e.tier); return `
        <div class="item"><canvas class="egg" data-eggc="${e.id}"></canvas><div class="name">${esc(e.name)}</div><div class="meta">${odds(e.tier)}</div>
        <button class="btn gold" data-buy="${e.id}" ${G.octets < E.price ? 'disabled' : ''}>Acheter · ${fmt(E.price)} o</button></div>`; }).join('') || '<p class="sub">Plus d’œufs pour l’instant, reviens bientôt</p>'}</div>
      <h2>Nourriture</h2>
      <p class="sub">Granules binaires 100 % open source</p>
      <div class="grid">${[[10, 15], [30, 40], [100, 120]].map(([n, p]) => `
        <div class="item"><canvas class="egg" data-food="${n}"></canvas><div class="name">${n} granules</div><div class="meta">${(p / n).toFixed(1)} o la granule</div>
        <button class="btn gold" data-foodbuy="${n}" data-price="${p}" ${G.octets < p ? 'disabled' : ''}>Acheter · ${p} o</button></div>`).join('')}</div>
      <h2>Déco d’aquarium</h2>
      <p class="sub">Achète, puis pose-la dans l’aquarium avec le bouton Déco · ${(cur().deco || []).length}/${MAX_DECO} dans ${esc(tankName(cur()))}</p>
      <div class="grid">${Object.entries(DECOS).map(([k, D]) => `
        <div class="item"><canvas class="decoprev" data-decoprev="${k}"></canvas><div class="name">${esc(D.name)}</div><div class="meta">${esc(D.desc)}</div>
        <button class="btn gold" data-decobuy="${k}" ${G.octets < D.price ? 'disabled' : ''}>Acheter · ${fmt(D.price)} o</button></div>`).join('')}</div>
      <h2 id="shop-styles">Styles d’aquarium</h2>
      <p class="sub">Change complètement le look d’un aquarium. Un style acheté marche sur tous tes aquariums.</p>
      <div class="pills">${G.tanks.map((x) => `<button class="pill ${x === styleTank() ? 'on' : ''}" data-skintank="${x.id}">${esc(tankName(x))}</button>`).join('')}</div>
      <div class="grid">${Object.entries(TANK_SKINS).map(([k, S]) => { const own = G.skins.includes(k), on = styleTank().skin === k || (!styleTank().skin && k === 'classique'); return `
        <div class="item"><canvas class="tankprev" data-skinprev="${k}"></canvas><div class="name">${esc(S.name)}</div><div><span class="tag" style="color:${RARITIES[S.rar].color}">${RARITIES[S.rar].name}</span></div><div class="meta">${esc(S.desc)}</div>
        ${on ? '<button class="btn" disabled>Appliqué ✓</button>' : own ? `<button class="btn pink" data-skinapply="${k}">Appliquer</button>` : `<button class="btn gold" data-skinbuy="${k}" ${G.octets < S.price ? 'disabled' : ''}>Acheter · ${fmt(S.price)} o</button>`}</div>`; }).join('')}</div>
      <h2 id="shop-tanks">Aquariums</h2>
      <p class="sub">${G.tanks.length} / ${MAX_TANKS} aquariums dans ta chambre</p>
      <div class="grid">
        ${Object.entries(TANKS).map(([k, X]) => `
        <div class="item"><canvas class="tankprev" data-tankprev="${k}"></canvas><div class="name">${esc(X.name)}</div><div class="meta">${esc(X.desc)} · ${X.cap} places</div>
        <button class="btn gold" data-newtank="${k}" ${G.octets < TANK_INFO[k].price || full ? 'disabled' : ''}>${full ? 'Chambre pleine' : `Acheter · ${fmt(TANK_INFO[k].price)} o`}</button></div>`).join('')}
        <div class="item"><canvas class="tankprev" data-tankprev="${T.type}"></canvas><div class="name">Agrandir ${esc(tankName(T))}</div><div class="meta">+2 places (il en a ${T.cap})</div>
        <button class="btn gold" data-up="1" ${G.octets < upPrice ? 'disabled' : ''}>Acheter · ${fmt(upPrice)} o</button></div>
      </div>
    </div>`;
  requestAnimationFrame(() => {
    document.querySelectorAll('#v-shop [data-eggc]').forEach((c) => paintEgg(c, G.shop.eggs.find((e) => e.id === c.dataset.eggc)));
    document.querySelectorAll('#v-shop [data-tankprev]').forEach((c) => paintTankPreview(c, c.dataset.tankprev));
    document.querySelectorAll('#v-shop canvas[data-food]').forEach((c) => paintFood(c, +c.dataset.food));
    document.querySelectorAll('#v-shop [data-decoprev]').forEach((c) => paintDeco(c, c.dataset.decoprev));
    document.querySelectorAll('#v-shop [data-skinprev]').forEach((c) => paintTankPreview(c, styleTank().type, c.dataset.skinprev));
  });
}
function paintFood(cv, n) {
  const F = fitCanvas(cv); if (!F) return; const { c, w, h } = F; c.clearRect(0, 0, w, h);
  const bw = Math.min(w * 0.4, h * 0.6) * (n >= 100 ? 1.2 : n >= 30 ? 1.05 : 0.9), bh = bw * 1.25, x = w / 2 - bw / 2, y = h / 2 - bh / 2;
  const g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, '#ff9f43'); g.addColorStop(1, '#ff6fb1');
  c.fillStyle = g; rrect(c, x, y, bw, bh, 10); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; rrect(c, x + bw * 0.15, y + bh * 0.3, bw * 0.7, bh * 0.4, 6); c.fill();
  c.fillStyle = '#3a2350'; c.font = `800 ${bw * 0.22}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0101', w / 2, y + bh * 0.5); c.textAlign = 'left';
  c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y + bh * 0.08, bw, 4);
}
$('#v-shop').onclick = (ev) => {
  const b = ev.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.buy) {
    const e = G.shop.eggs.find((x) => x.id === b.dataset.buy), E = EGG_TIERS.find((x) => x.id === e.tier);
    if (G.octets < E.price) return;
    G.octets -= E.price; G.inv.push({ id: uid(), tier: e.tier, hue: e.hue, pat: e.pat, name: e.name });
    G.shop.eggs = G.shop.eggs.filter((x) => x !== e);
    log(`Acheté : ${e.name} · pose-le dans un aquarium (bouton Œufs)`);
  } else if (b.dataset.skintank) { shopTank = b.dataset.skintank; renderShop(); setTimeout(() => $('#shop-styles')?.scrollIntoView(), 0); return;
  } else if (b.dataset.skinbuy) {
    const k = b.dataset.skinbuy, S = TANK_SKINS[k]; if (!S || G.octets < S.price) return;
    G.octets -= S.price; G.skins.push(k); styleTank().skin = k; log(`Nouveau style : ${S.name} sur ${tankName(styleTank())} !`);
  } else if (b.dataset.skinapply) {
    styleTank().skin = b.dataset.skinapply; log(`${tankName(styleTank())} passe en style ${TANK_SKINS[b.dataset.skinapply].name}`);
  } else if (b.dataset.decobuy) {
    const D = DECOS[b.dataset.decobuy]; if (!D || G.octets < D.price) return;
    G.octets -= D.price; G.decoInv.push({ id: uid(), kind: b.dataset.decobuy });
    log(`Acheté : ${D.name} · pose-la avec le bouton Déco de l’aquarium`);
  } else if (b.dataset.foodbuy) {
    const p = +b.dataset.price; if (G.octets < p) return;
    G.octets -= p; G.food += +b.dataset.foodbuy; log(`+${b.dataset.foodbuy} granules`);
  } else if (b.dataset.up) {
    const T = cur(), p = 300 * Math.pow(2, (T.cap - TANKS[T.type].cap) / 2); if (G.octets < p) return;
    G.octets -= p; T.cap += 2; log(`${tankName(T)} agrandi : ${T.cap} places`);
  } else if (b.dataset.newtank) {
    const k = b.dataset.newtank; if (G.octets < TANK_INFO[k].price || G.tanks.length >= MAX_TANKS) return;
    G.octets -= TANK_INFO[k].price; const T = newTank(k); G.tanks.push(T); G.cur = T.id;
    log(`Nouvel aquarium dans ta chambre : ${tankName(T)} !`); dotTab('room');
  }
  const sc0 = $('#v-shop').scrollTop; save(); hud(); renderShop(); $('#v-shop').scrollTop = sc0;
};


// friends: a fish travels as a code to copy and send
const sum = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h.toString(36); };
const b64e = (s) => btoa(unescape(encodeURIComponent(s)));
const b64d = (s) => decodeURIComponent(escape(atob(s)));
$('#v-friends').onclick = (ev) => {
  const s = ev.target.closest('[data-send]');
  if (s) {
    const f = G.fish.find((x) => x.id === s.dataset.send);
    confirmBox('Envoyer ?', `<b>${esc(f.name)}</b> va quitter ton aquarium. Tu recevras un code à envoyer à ton ami·e.`, 'Envoyer', () => {
      const body = b64e(JSON.stringify({ i: uid(), s: f.sp, m: f.mut, a: f.alt ? 1 : 0, j: f.jit, e: +f.seed.toFixed(2), z: +f.size.toFixed(2), g: +f.growth.toFixed(3), n: f.name, b: f.fed || 0 }));
      const code = `AQUA1.${body}.${sum(body)}`;
      G.fish = G.fish.filter((x) => x !== f); live.delete(f.id); G.sent++; releaseSpecies(f);
      const w = G.wall.find((x) => x.id === f.id); if (w) w.status = 'envoyé·e à un·e ami·e';
      save(); hud(); renderFriends();
      openModal(`<h3>${esc(f.name)} est prêt·e à partir</h3><p>Copie ce code et envoie-le à ton ami·e :</p><textarea readonly id="m-code">${esc(code)}</textarea><div class="acts"><button class="btn green" id="m-copy">Copier</button><button class="btn" id="m-x">Fermer</button></div>`);
      $('#m-copy').onclick = () => { navigator.clipboard?.writeText(code).then(() => { $('#m-copy').textContent = 'Copié !'; }).catch(() => { $('#m-code').select(); }); };
      $('#m-x').onclick = closeModal;
    });
  }
  if (ev.target.id === 'f-get') {
    const raw = $('#f-code').value.trim();
    try {
      const [tag, body, chk] = raw.split('.');
      if (tag !== 'AQUA1' || !body || sum(body) !== chk) throw new Error('code abîmé');
      const o = JSON.parse(b64d(body));
      if (!SPECIES_BY_ID[o.s]) throw new Error('espèce inconnue');
      if (G.imported.includes(o.i)) throw new Error('ce poisson est déjà arrivé chez toi');
      const T = used(cur()) < cur().cap ? cur() : G.tanks.find((x) => used(x) < x.cap);
      if (!T) throw new Error('tous tes aquariums sont pleins');
      const f = { id: uid(), tank: T.id, sp: o.s, mut: MUTATIONS[o.m] ? o.m : null, alt: !!o.a, jit: clamp(+o.j || 0, -20, 20), seed: +o.e || 1, size: clamp(+o.z || 1, 0.8, 1.2), growth: clamp(+o.g || 0.1, 0.04, 1), name: String(o.n || 'Invité').slice(0, 20), fed: +o.b || 0, born: now() };
      G.fish.push(f); G.imported.push(o.i); G.codex[f.sp] = true;
      takePhoto(f, true); if (typeof claimSpecies === 'function') claimSpecies();
      log(`${f.name} est arrivé·e de chez ton ami·e !`);
      save(); hud(); renderFriends(); $('#f-code').value = '';
      openModal(`<h3>Bienvenue ${esc(f.name)} !</h3><p>${esc(spName(f))} a rejoint ${esc(tankName(T))}. Sa photo est dans ta chambre.</p><canvas id="m-fish"></canvas><div class="acts"><button class="btn pink" id="m-x">Voir l’aquarium</button></div>`);
      paintFish($('#m-fish'), f);
      $('#m-x').onclick = () => { closeModal(); G.cur = T.id; go('aqua'); };
    } catch (e) { openModal(`<h3>Oups</h3><p>Ce code ne marche pas : ${esc(e.message || 'code invalide')}.</p><div class="acts"><button class="btn" id="m-x">OK</button></div>`); $('#m-x').onclick = closeModal; }
  }
};

let roomCat = 'scene';
function renderRoom() {
  const scene = G.room.scene === 'matrix' ? 'matrix' : 'chambre', cats = Object.entries(ROOM_OPTS).filter(([k, C]) => k === 'scene' || (C.for || 'chambre') === scene);
  if (!cats.some(([k]) => k === roomCat)) roomCat = 'scene';
  const w = [...G.wall].reverse(), cat = ROOM_OPTS[roomCat];
  $('#room-wall').innerHTML = `
    <h2>${scene === 'matrix' ? 'Personnaliser mon terminal' : 'Personnaliser ma chambre'}</h2>
    <p class="sub">${scene === 'matrix' ? 'Couleur, fond, style des fenêtres… Déplace et agrandis les fenêtres directement dessus.' : 'Change les murs, la vue, le sol…'} Ce que tu achètes reste à toi pour toujours.${scene === 'matrix' ? ' <button class="linkbtn" id="term-reset">Remettre les fenêtres en place</button>' : ''}</p>
    <div class="pills">${cats.map(([k, C]) => `<button class="pill ${k === roomCat ? 'on' : ''}" data-rcat="${k}">${C.label}</button>`).join('')}</div>
    <div class="opts">${Object.entries(cat.opts).map(([id, o]) => { const own = !o.price || G.owned.includes(roomCat + ':' + id), on = G.room[roomCat] === id; return `
      <button class="opt ${on ? 'on' : ''}" data-ropt="${id}" ${!own && G.octets < o.price ? 'disabled' : ''}><span class="sw" style="background:${o.sw}"></span><b>${esc(o.name)}</b><small>${on ? 'Choisi ✓' : own ? 'Choisir' : fmt(o.price) + ' octets'}</small></button>`; }).join('')}</div>
`;
}
// ---------------------------------------------------------------- the bank: buy octets (test mode) or watch an ad
const PACKS = [
  { id: 'p1', oct: 500, eur: 99, name: 'Petite poignée' },
  { id: 'p2', oct: 1500, eur: 249, name: 'Sac d’octets', tag: 'populaire' },
  { id: 'p3', oct: 5000, eur: 699, name: 'Coffre d’octets', tag: '+20 % offerts' },
  { id: 'p4', oct: 15000, eur: 1499, name: 'Serveur entier', tag: 'meilleur prix' },
];
const AD_REWARD = 10, AD_SECONDS = 15, AD_PER_DAY = 20, AD_COOLDOWN = 30;
const eur = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
function bank() { const day = new Date().toDateString(); G.bank = G.bank || { cents: 0, packs: 0, ads: 0, adDay: day, adToday: 0, adLast: 0 }; if (G.bank.adDay !== day) { G.bank.adDay = day; G.bank.adToday = 0; } return G.bank; }
function renderBank() {
  const B = bank(), wait = Math.max(0, Math.ceil(AD_COOLDOWN - (now() - B.adLast) / 1000)), left = AD_PER_DAY - B.adToday;
  $('#v-bank').innerHTML = `
    <div>
      <div class="testbar">MODE TEST · aucun vrai paiement, rien n’est débité. Les achats sont simulés pour voir à quoi ressemblerait la boutique.</div>
      <h2>Regarder une pub</h2>
      <p class="sub">Une courte pub de ${AD_SECONDS} secondes = <b style="color:var(--gold)">+${AD_REWARD} octets</b>. Encore ${left} pub${left > 1 ? 's' : ''} aujourd’hui.</p>
      <div class="adcard"><canvas id="ad-prev"></canvas><div><b>+${AD_REWARD} octets</b><small>${left <= 0 ? 'Reviens demain pour d’autres pubs' : wait ? `Prochaine pub dans <span id="ad-wait">${wait}</span> s` : 'Prête !'}</small></div>
        <button class="btn green" id="ad-go" ${left <= 0 || wait ? 'disabled' : ''}>Regarder la pub</button></div>
      <h2>Acheter des octets</h2>
      <p class="sub">Pour aller plus vite vers les œufs rares, les styles et les décos.</p>
      <div class="grid packs">${PACKS.map((P, i) => `
        <div class="item pack">${P.tag ? `<span class="ptag">${P.tag}</span>` : ''}<canvas data-pack="${i}"></canvas>
          <div class="name">${fmt(P.oct)} octets</div><div class="meta">${esc(P.name)}</div>
          <button class="btn gold" data-buypack="${P.id}">${eur(P.eur)}</button></div>`).join('')}</div>
      <h2>Tes chiffres (test)</h2>
      <div class="stats-test">
        <div><b>${eur(B.cents)}</b><small>dépensés (simulés)</small></div>
        <div><b>${B.packs}</b><small>pack${B.packs > 1 ? 's' : ''} acheté${B.packs > 1 ? 's' : ''}</small></div>
        <div><b>${B.ads}</b><small>pub${B.ads > 1 ? 's' : ''} regardée${B.ads > 1 ? 's' : ''}</small></div>
        <div><b>${eur(B.ads * 1.5)}</b><small>revenus pub estimés (~15 € / 1000 vues)</small></div>
      </div>
    </div>`;
  requestAnimationFrame(() => { document.querySelectorAll('#v-bank [data-pack]').forEach((c) => paintPack(c, +c.dataset.pack)); paintAd($('#ad-prev'), 0, true); });
}
function paintPack(cv, i) {
  const F = fitCanvas(cv); if (!F) return; const { c, w, h } = F; c.clearRect(0, 0, w, h);
  const n = [3, 6, 10, 16][i], R = srand(i * 9 + 3);
  for (let k = 0; k < n; k++) {
    const x = w / 2 + (R() - 0.5) * w * 0.5, y = h * 0.62 - (R()) * h * 0.35, r = Math.min(w, h) * (0.11 - i * 0.012);
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#fff2b8'); g.addColorStop(0.5, '#ffd166'); g.addColorStop(1, '#c98a1b');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(150,90,10,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * 0.65, 0, 7); c.stroke();
  }
  if (i >= 2) { c.fillStyle = 'rgba(255,209,102,.18)'; c.beginPath(); c.arc(w / 2, h / 2, Math.min(w, h) * 0.45, 0, 7); c.fill(); }
}
// a made-up ad, drawn in the page
const ADS = [
  { t: 'Granules Turbo™', s: 'Tes poissons grandissent… exactement pareil, mais avec style.', hue: 30 },
  { t: 'Bocal.Pro 2026', s: 'Le seul bocal avec le Wi-Fi. Pourquoi ? Personne ne sait.', hue: 200 },
  { t: 'Anti-bug 3000', s: 'Supprime 0 % des segfaults. Garanti.', hue: 140 },
  { t: 'Club des Poissons Rares', s: 'Rejoins 3 collectionneurs et un chat.', hue: 300 },
];
function paintAd(cv, t, still, ad = ADS[0]) {
  const F = fitCanvas(cv); if (!F) return; const { c, w, h } = F;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, `hsl(${ad.hue} 70% 22%)`); g.addColorStop(1, `hsl(${ad.hue + 60} 70% 12%)`);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { const x = (hash(i, 1) * w + t * 30 * (1 + hash(i, 2))) % w, y = h - ((hash(i, 3) * h + t * 40) % h); c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x, y, 3 + hash(i, 4) * 6, 0, 7); c.stroke(); }
  if (still) { c.fillStyle = '#fff'; c.font = `900 ${Math.min(w, h) * 0.32}px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('▶', w / 2, h / 2); c.textAlign = 'left'; c.textBaseline = 'top'; return; }
  const fx = w * 0.5 + Math.sin(t * 1.2) * w * 0.25, fy = h * 0.42 + Math.sin(t * 2) * h * 0.05;
  c.font = `700 ${Math.max(9, h / 18)}px ${MONO}`; c.fillStyle = `hsl(${ad.hue + 30} 90% 70%)`; c.textAlign = 'center';
  c.fillText(Math.cos(t * 1.2) > 0 ? '><(((º>' : '<º)))><', fx, fy);
  c.fillStyle = '#fff'; c.font = `900 ${Math.min(w / 10, 30)}px ${UI}`; c.fillText(ad.t, w / 2, h * 0.62);
  let fs2 = 14; c.font = `700 ${fs2}px ${UI}`; while (fs2 > 8 && c.measureText(ad.s).width > w * 0.9) { fs2--; c.font = `700 ${fs2}px ${UI}`; }
  c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(ad.s, w / 2, h * 0.62 + Math.min(w / 10, 30) + 10);
  c.textAlign = 'left';
}
function watchAd() {
  const B = bank(); if (B.adToday >= AD_PER_DAY || now() - B.adLast < AD_COOLDOWN * 1000) return;
  const ad = pick(ADS), t0 = performance.now();
  openModal(`<h3>Publicité</h3><p class="adnote">Pub de test · ta récompense arrive à la fin</p><canvas id="ad-cv" class="adcv"></canvas><div class="adbar"><i id="ad-bar"></i></div><div class="acts"><button class="btn" id="ad-x">Fermer (sans récompense)</button><button class="btn green" id="ad-ok" disabled>Encore <span id="ad-s">${AD_SECONDS}</span> s</button></div>`);
  let done = false, raf = 0;
  const tick = () => {
    if (!$('#ad-cv')) return;
    const el = (performance.now() - t0) / 1000;
    paintAd($('#ad-cv'), el, false, ad);
    $('#ad-bar').style.width = Math.min(100, el / AD_SECONDS * 100) + '%';
    if (el >= AD_SECONDS && !done) { done = true; const b = $('#ad-ok'); b.disabled = false; b.textContent = `Récupérer +${AD_REWARD} octets`; }
    else if (!done) $('#ad-s').textContent = Math.ceil(AD_SECONDS - el);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  $('#ad-x').onclick = () => { cancelAnimationFrame(raf); closeModal(); };
  $('#ad-ok').onclick = () => {
    if (!done) return; cancelAnimationFrame(raf);
    B.ads++; B.adToday++; B.adLast = now(); G.octets += AD_REWARD;
    log(`Merci d’avoir regardé la pub : +${AD_REWARD} octets`); save(); hud(); closeModal(); renderBank(); coinBurst();
  };
}
function buyPack(id) {
  const P = PACKS.find((x) => x.id === id); if (!P) return;
  openModal(`<h3>${fmt(P.oct)} octets</h3><div class="testbar">MODE TEST · aucun paiement réel</div>
    <div class="receipt"><span>${esc(P.name)}</span><b>${eur(P.eur)}</b></div>
    <p>Dans la vraie version, ici s’ouvrirait le paiement sécurisé (Apple Pay, carte…). Pour l’instant on fait semblant.</p>
    <div class="acts"><button class="btn" id="m-x">Annuler</button><button class="btn gold" id="m-pay">Simuler le paiement</button></div>`);
  $('#m-x').onclick = closeModal;
  $('#m-pay').onclick = () => {
    const b = $('#m-pay'); b.disabled = true; b.textContent = 'Paiement…';
    setTimeout(() => {
      const B = bank(); B.cents += P.eur; B.packs++; G.octets += P.oct;
      log(`+${fmt(P.oct)} octets (achat test)`); save(); hud();
      openModal(`<h3>C’est fait !</h3><p><b style="color:var(--gold)">+${fmt(P.oct)} octets</b> ajoutés. (Achat simulé, rien n’a été payé.)</p><div class="acts"><button class="btn pink" id="m-x">Super</button></div>`);
      $('#m-x').onclick = () => { closeModal(); renderBank(); coinBurst(); };
    }, 900);
  };
}
function coinBurst() {
  const el = $('.chip-oct'); if (!el) return;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
$('#v-bank').onclick = (ev) => {
  if (ev.target.closest('#ad-go')) watchAd();
  const b = ev.target.closest('[data-buypack]'); if (b) buyPack(b.dataset.buypack);
};
document.querySelector('.chip-oct').onclick = () => go('bank');

// the collection journal has its own page
function renderCodex() {
  const w = G.wall;
  $('#v-codex').innerHTML = `<div>
    <h2>Mon journal de collection</h2>
    <p class="sub">${new Set(G.wall.map((p) => p.sp)).size} espèce${new Set(G.wall.map((p) => p.sp)).size > 1 ? 's' : ''} en photo sur ${SPECIES.length} · ${w.length} photo${w.length > 1 ? 's' : ''} · ${G.sold} vendu${G.sold > 1 ? 's' : ''} · ${fmt(G.earned)} octets gagnés</p>
    <div class="jsearch"><input type="search" id="j-q" placeholder="Chercher une fonction : printf, ldap_bind, glVertex…" autocomplete="off"><span class="sub" id="j-count"></span></div>
    <div id="j-res"></div>
    <div id="journal">${bookHTML()}</div>
    <h2 style="margin-top:34px">Mutations possibles · ${Object.keys(MUTATIONS).length}</h2>
    <p class="sub">N’importe quelle espèce peut naître avec une mutation (et parfois en variante de couleur, ${Math.round(ALT_CHANCE * 100)} % de chance). Elles font grimper sa valeur.</p>
    <div class="muts">${Object.entries(MUTATIONS).sort((a, b) => b[1].chance - a[1].chance).map(([k, m]) => `<div class="mut"><canvas data-mut="${k}"></canvas><b style="color:${m.color}">${m.name}</b><small>${(m.chance * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % de chance · valeur ×${String(m.value).replace('.', ',')}</small></div>`).join('')}</div></div>`;
  paintBook();
  $('#j-q').oninput = () => { $('#j-res').innerHTML = jsearchHTML($('#j-q').value); paintJHits(); };
  api('species/count').then((c) => { const el = $('#j-count'); if (el) el.textContent = `${fmt(c.taken)} / ${fmt(c.total)} espèces ont déjà un·e propriétaire`; }).catch(() => {});
  requestAnimationFrame(() => document.querySelectorAll('#v-codex [data-mut]').forEach((c) => paintFish(c, { sp: (SPECIES.find((x) => x.name === 'putchar') || SPECIES[0]).id, mut: c.dataset.mut, jit: 0, seed: 2, size: 1, growth: 1 })));
}
$('#v-codex').onclick = (ev) => bookClick(ev);
function paintAll(root, find, opts = {}) {
  requestAnimationFrame(() => document.querySelectorAll(`${root} [data-paint]`).forEach((c) => { const f = find(c.dataset.paint); if (f) paintFish(c, f, opts); }));
}

// ---------------------------------------------------------------- navigation
let view = 'room';
function go(v) {
  view = v;
  document.querySelectorAll('#tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.v === v); if (b.dataset.v === v) b.querySelector('.dot')?.remove(); });
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('on', s.id === 'v-' + v));
  if (v !== 'aqua') { setMode(null); selected = null; $('#card').hidden = true; }
  if (v === 'aqua') { resize(); renderTankNav(); }
  if (v === 'room') resizeRoom();
  ({ room: renderRoom, fish: renderFiches, shop: renderShop, sell: () => renderMarket(), friends: () => renderFriends(), codex: renderCodex, bank: renderBank, profile: () => renderProfile() })[v]?.();
  hud();
}
$('#tabs').onclick = (ev) => { const b = ev.target.closest('[data-v]'); if (b) go(b.dataset.v); };

// ---------------------------------------------------------------- start screen
function startScreen() {
  document.querySelector('.start')?.remove();
  const el = document.createElement('div'); el.className = 'start home';
  el.innerHTML = `<canvas class="sea" id="sea"></canvas>
    <div class="land">
      <section class="pitch">
        <span class="logo-fish">&gt;&lt;(((º&gt;  &lt;º)))&gt;&lt;</span>
        <h1>aquarium<i>.ascii</i></h1>
        <p class="tagline">Élève des poissons faits de code. Fais éclore des œufs bizarres, décore ta chambre, chasse les bugs dans l’eau et montre ta vitrine à tes potes.</p>
        <div id="land-invite"></div>
        <ul class="feats">
          <li><b>${SPECIES.length}</b><span>espèces nommées d’après le man et les projets 42, de bzero à minishell</span></li>
          <li><b>${Object.keys(TANK_SKINS).length}</b><span>styles d’aquarium : Abysse épique, Galaxie, Matrix…</span></li>
          <li><b>42</b><span>retrouve tes potes de 42 par leur login</span></li>
          <li><b>+1</b><span>œuf offert pour toi et ton pote quand tu le parraines</span></li>
        </ul>
      </section>
      <section class="authcard" id="land-auth"></section>
    </div>
    <p class="land-foot">Un jeu fait main · gratuit · <button class="linkbtn" id="land-install">installer l’app</button></p>`;
  document.body.append(el);
  swimSea(el.querySelector('#sea'));
  window.landingReady?.();
}
// the landing page background: ASCII fish swimming by
function swimSea(cv) {
  const pool = ['C', 'R', 'E', 'L', 'M'].flatMap((r) => SPECIES.filter((s) => s.r === r && !SHAPES[s.shape].jelly).slice(0, 2));
  let fish = [], W = 0, H = 0, c = null, dpr = 1;
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = W < 640 ? 5 : 8;
    fish = Array.from({ length: n }, (_, i) => { const sp = pool[i % pool.length], dir = i % 2 ? 1 : -1; return { f: { sp: sp.id, mut: i === 3 ? 'holo' : i === 6 ? 'dore' : null, jit: 0, seed: i + 1, size: 1, growth: 1 }, x: Math.random() * W, y: H * (0.12 + 0.76 * (i + 0.5) / n), v: (18 + Math.random() * 22) * dir, S: Math.min(W, H) * (0.1 + Math.random() * 0.07), ph: Math.random() * 6 }; });
  };
  size(); addEventListener('resize', size);
  const loop = (ts) => {
    if (!cv.isConnected) { removeEventListener('resize', size); return; }
    const t = ts / 1000;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1a3a'); g.addColorStop(1, '#070512'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { const x = (i / 5) * W + Math.sin(t * 0.2 + i) * 60; const lg = c.createLinearGradient(x, 0, x + 140, H); lg.addColorStop(0, 'rgba(120,180,255,.07)'); lg.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 260, H); c.lineTo(x + 120, H); c.fill(); }
    for (let i = 0; i < 26; i++) { const x = hash(i, 5) * W + Math.sin(t + i) * 8, y = H - ((hash(i, 6) * H + t * (20 + hash(i, 7) * 30)) % H); c.strokeStyle = 'rgba(200,230,255,.25)'; c.beginPath(); c.arc(x, y, 2 + hash(i, 8) * 4, 0, 7); c.stroke(); }
    const fs = W < 640 ? 6 : 8; c.font = `600 ${fs}px ${MONO}`; c.textBaseline = 'top';
    for (const F of fish) {
      F.x += F.v / 60; const m = F.S * 3;
      if (F.v > 0 && F.x > W + m) F.x = -m; if (F.v < 0 && F.x < -m) F.x = W + m;
      drawFish(c, F.f, F.x, F.y + Math.sin(t * 0.8 + F.ph) * 14, F.S, Math.sign(F.v), Math.cos(t * 0.8 + F.ph) * 0.12 * Math.sign(F.v), t, { cw: fs * 0.62, ch: fs, tick: Math.floor(t * 8), swim: 0.7 });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), saveT = 0, slowT = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  const t = ts / 1000;
  step(dt, t);
  if (view === 'aqua') drawAqua(t);
  else if (view === 'room') drawRoom(t);
  saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  slowT += dt;
  if (slowT > 1) {
    slowT = 0;
    if (view === 'fish') document.querySelectorAll('[data-eggt]').forEach((m) => { const e = G.eggs.find((x) => x.id === m.dataset.eggt); if (e) m.textContent = Math.max(0, Math.ceil((e.start + e.dur - now()) / 1000)); });
    if (view === 'aqua') renderTankNav();
    if (view === 'bank') { const s2 = $('#ad-wait'); if (s2) { const B = bank(), wt = Math.max(0, Math.ceil(AD_COOLDOWN - (now() - B.adLast) / 1000)); if (wt) s2.textContent = wt; else renderBank(); } }
  }
  hud();
  requestAnimationFrame(frame);
}
let BOOTED = false;
function boot(first) {
  BOOTED = true;
  const away = (now() - G.last) / 1000;
  if (away > 5) {
    for (const T of G.tanks) T.dirt = Math.min(100, T.dirt + away * (1 + 0.6 * fishIn(T).length) / 60);
    if (away > 120) G.log = [`Tu étais partie ${away > 3600 ? Math.round(away / 3600) + ' h' : Math.round(away / 60) + ' min'} · pense à vérifier l’eau`];
  }
  $('#log').innerHTML = G.log.map((m) => `<p>${esc(m)}</p>`).join('');
  go(first || 'room');
  requestAnimationFrame((ts) => { last = ts; requestAnimationFrame(frame); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);

$('#b-move').onclick = () => moveFishModal();
G = load(); if (G) fixNames();
// coming back from the 42 sign-in page: the server puts the result in the address (#t42=token, #e42=error, #l42=login)
const H42 = (() => {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('t42') && !h.has('e42') && !h.has('l42')) return null;
  history.replaceState(null, '', location.pathname); // also drops the ?state=&code= Netlify copies over
  if (h.get('t42')) try { localStorage.setItem('aquarium.ascii.tok', h.get('t42')); } catch {}
  return { tok: h.get('t42'), isNew: h.get('new') === '1', err: h.get('e42'), linked: h.get('l42') };
})();
// you need an account: without a login the landing page shows first (a game already on this device is kept)
const HAS_TOK = (() => { try { return !!localStorage.getItem('aquarium.ascii.tok'); } catch { return false; } })();
if (G && HAS_TOK && !(H42 && H42.tok)) boot(); else startScreen();
