'use strict';
// ============ the "terminal" scene: a desktop where each tank is a terminal window you can move, resize, maximize or minimize ============
const TERM_THEMES = {
  vert:   { g: '0,255,90',    dim: '0,140,50',   hot: '200,255,210', bg: '1,4,2' },
  ambre:  { g: '255,176,0',   dim: '150,95,0',   hot: '255,232,170', bg: '6,4,0' },
  cyan:   { g: '0,220,255',   dim: '0,110,140',  hot: '205,248,255', bg: '0,4,7' },
  rose:   { g: '255,111,177', dim: '150,50,100', hot: '255,215,235', bg: '7,2,6' },
  violet: { g: '176,120,255', dim: '90,55,150',  hot: '232,218,255', bg: '4,2,9' },
  blanc:  { g: '225,230,238', dim: '105,110,122', hot: '255,255,255', bg: '5,6,8' },
};
const MX = { ...TERM_THEMES.vert };
const RAIN_CH = '01010110<>{}[]#$%&*+=ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ';
const TERM_MINW = 150, TERM_MINH = 110;
const termOpt = (cat) => { const id = roomNow()[cat]; return ROOM_OPTS[cat].opts[id] ? id : ROOM_DEFAULT[cat]; };
const taskH = () => (RW < 760 ? 30 : 28);
const titleH = () => (RW < 760 ? 26 : 24);

// ---------------------------------------------------------------- backgrounds
// digital rain kept on its own canvas: each step only the column heads are drawn, the rest fades
const RAIN = { cv: null, c: null, w: 0, h: 0, y: [], sp: [], acc: 0, last: 0 };
function rainLayer(w, h, t) {
  const dpr = Math.min(2, devicePixelRatio || 1), fs = w < 640 ? 12 : 14;
  if (!RAIN.cv) { RAIN.cv = document.createElement('canvas'); RAIN.c = RAIN.cv.getContext('2d'); }
  if (RAIN.w !== w || RAIN.h !== h) {
    RAIN.w = w; RAIN.h = h; RAIN.cv.width = w * dpr; RAIN.cv.height = h * dpr; RAIN.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.ceil(w / fs); RAIN.y = Array.from({ length: n }, () => Math.random() * h); RAIN.sp = Array.from({ length: n }, () => 0.5 + Math.random());
  }
  const c = RAIN.c, dt = Math.min(0.1, t - (RAIN.last || t)); RAIN.last = t; RAIN.acc += dt;
  if (RAIN.acc < 1 / 24) return RAIN.cv;
  RAIN.acc = 0;
  c.fillStyle = `rgba(${MX.bg},.16)`; c.fillRect(0, 0, w, h);
  c.font = `600 ${fs}px ${MONO}`; c.textBaseline = 'top';
  for (let i = 0; i < RAIN.y.length; i++) {
    const ch = RAIN_CH[(Math.random() * RAIN_CH.length) | 0];
    c.fillStyle = `rgba(${MX.dim},.9)`; c.fillText(ch, i * fs, RAIN.y[i] - fs * RAIN.sp[i] * 1.2);
    c.fillStyle = `rgba(${MX.hot},.95)`; c.fillText(ch, i * fs, RAIN.y[i]);
    RAIN.y[i] += fs * RAIN.sp[i] * 1.2;
    if (RAIN.y[i] > h && Math.random() > 0.96) RAIN.y[i] = -fs * Math.random() * 10;
  }
  return RAIN.cv;
}
function drawTermBg(c, w, h, t) {
  const bg = termOpt('tBg');
  c.fillStyle = `rgb(${MX.bg})`; c.fillRect(0, 0, w, h);
  if (bg === 'pluie') { c.globalAlpha = 0.55; c.drawImage(rainLayer(w, h, t), 0, 0, w, h); c.globalAlpha = 1; }
  else if (bg === 'grille') { // synthwave horizon: a striped sun and a grid rolling toward you
    const FY = h * 0.62, vp = { x: w / 2, y: FY - (h - FY) * 1.4 };
    const sky = c.createLinearGradient(0, 0, 0, FY); sky.addColorStop(0, `rgb(${MX.bg})`); sky.addColorStop(1, `rgba(${MX.dim},.35)`); c.fillStyle = sky; c.fillRect(0, 0, w, FY);
    const R = Math.min(w, h) * 0.2, sun = c.createLinearGradient(0, FY - R, 0, FY); sun.addColorStop(0, `rgb(${MX.hot})`); sun.addColorStop(1, `rgb(${MX.g})`);
    c.save(); c.beginPath(); c.arc(w / 2, FY, R, Math.PI, 0); c.clip(); c.fillStyle = sun; c.fillRect(w / 2 - R, FY - R, R * 2, R);
    c.fillStyle = `rgb(${MX.bg})`; for (let k = 0; k < 6; k++) { const y = FY - R * 0.45 + k * R * 0.1; c.fillRect(w / 2 - R, y, R * 2, 2 + k * 1.2); } c.restore();
    c.fillStyle = '#000'; c.fillRect(0, FY, w, h - FY);
    c.strokeStyle = `rgba(${MX.g},.4)`; c.lineWidth = 1;
    for (let x = -w; x <= w * 2; x += w / 14) { c.beginPath(); c.moveTo(vp.x + (x - vp.x) * (FY - vp.y) / (h - vp.y), FY); c.lineTo(x, h); c.stroke(); }
    for (let k = 0; k < 10; k++) { const z = 1 + ((k + (t * 0.6) % 1)) * 0.55, y = vp.y + (h - vp.y) / z; if (y < FY) continue; c.globalAlpha = Math.min(1, (y - FY) / (h - FY) + 0.2); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = `rgba(${MX.g},.7)`; c.fillRect(0, FY, w, 1.5);
  } else if (bg === 'etoiles') { // flying through stars
    for (let i = 0; i < 160; i++) {
      const z = (hash(i, 1) + t * 0.05 * (0.5 + hash(i, 3))) % 1, d = 1 / (1.08 - z);
      const x = w / 2 + (hash(i, 2) - 0.5) * w * 0.35 * d, y = h / 2 + (hash(i, 4) - 0.5) * h * 0.35 * d;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      c.fillStyle = i % 5 ? `rgba(${MX.hot},${z})` : `rgba(${MX.g},${z})`; const s = 0.6 + z * 2.2; c.fillRect(x, y, s, s);
    }
  } else { // plain with a faint dot grid
    c.fillStyle = `rgba(${MX.g},.09)`; for (let y = 11; y < h; y += 22) for (let x = 11; x < w; x += 22) c.fillRect(x, y, 1.5, 1.5);
  }
}
function termFx(c, w, h, t) {
  const fx = termOpt('tFx'); if (fx === 'net') return;
  const strong = fx === 'vieux';
  for (let y = 0; y < h; y += strong ? 3 : 4) { c.fillStyle = `rgba(0,0,0,${strong ? 0.22 : 0.12})`; c.fillRect(0, y, w, 1); }
  if (strong) {
    const by = ((t * 0.25) % 1.3) * h - h * 0.15; const bar = c.createLinearGradient(0, by, 0, by + h * 0.12); bar.addColorStop(0, `rgba(${MX.g},0)`); bar.addColorStop(0.5, `rgba(${MX.g},.05)`); bar.addColorStop(1, `rgba(${MX.g},0)`);
    c.fillStyle = bar; c.fillRect(0, by, w, h * 0.12);
    c.fillStyle = `rgba(${MX.g},${0.015 + 0.015 * Math.sin(t * 50)})`; c.fillRect(0, 0, w, h);
  }
  const v = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * (strong ? 0.25 : 0.35), w / 2, h * 0.45, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${strong ? 0.7 : 0.45})`);
  c.fillStyle = v; c.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- window layout, saved per device size (phone / computer)
function termIds() { return ['sys', 'log', ...G.tanks.map((T) => T.id)]; }
function termDefaults(w, h) {
  const desk = w >= 760, n = G.tanks.length, top = 0.025, bot = (h - taskH()) / h - 0.025, out = {};
  if (desk) { out.sys = { x: 0.012, y: top, w: 0.2, h: 0.44 }; out.log = { x: 0.012, y: top + 0.465, w: 0.2, h: bot - top - 0.465 }; }
  else { out.sys = { x: 0.025, y: top, w: 0.465, h: 0.2 }; out.log = { x: 0.51, y: top, w: 0.465, h: 0.2 }; }
  const ax = desk ? 0.225 : 0.025, aw = desk ? 0.763 : 0.95, ay = desk ? top : top + 0.215, ah = bot - ay;
  const cols = Math.max(1, Math.min(desk ? 3 : 2, n)), rows = Math.max(1, Math.ceil(n / cols));
  G.tanks.forEach((T, i) => { // fit each window to the shape of its tank so there is little empty black
    const cw = aw / cols, ch = ah / rows, a = TANK_INFO[T.type].aspect, TB = titleH();
    let pw = (cw - 0.01) * w, ph = (ch - 0.016) * h;
    const needH = (pw - 16) / a + TB + 16, needW = (ph - TB - 16) * a + 16;
    if (needH < ph) ph = Math.max(TERM_MINH, needH); else if (needW < pw) pw = Math.max(TERM_MINW, needW);
    const cx = ax + (i % cols) * cw + cw / 2, cy = ay + Math.floor(i / cols) * ch + ch / 2;
    out[T.id] = { x: cx - pw / w / 2, y: cy - ph / h / 2, w: pw / w, h: ph / h };
  });
  return out;
}
function termState() {
  const R = G.room; R.term ||= {};
  const K = RW >= 760 ? 'd' : 'm', S = (R.term[K] ||= { win: {}, wz: [] }), ids = termIds();
  let def = null;
  for (const id of ids) if (!S.win[id]) { def ||= termDefaults(RW, RH); S.win[id] = { ...def[id] }; }
  for (const id of Object.keys(S.win)) if (!ids.includes(id)) delete S.win[id];
  S.wz = S.wz.filter((id) => ids.includes(id)); for (const id of ids) if (!S.wz.includes(id)) S.wz.push(id);
  return S;
}
function termReset() { if (!G.room.term) return; delete G.room.term[RW >= 760 ? 'd' : 'm']; save(); }
// the window rectangle in pixels, kept reachable on screen
function winRect(f) {
  const w = Math.max(TERM_MINW, Math.min(RW, f.w * RW)), h = Math.max(TERM_MINH, Math.min(RH - taskH(), f.h * RH));
  const x = Math.max(60 - w, Math.min(RW - 60, f.x * RW)), y = Math.max(0, Math.min(RH - taskH() - titleH(), f.y * RH));
  return { x, y, w, h };
}
function termFront(S, id) { S.wz = S.wz.filter((x) => x !== id); S.wz.push(id); }
function termMax(f) {
  if (f.prev) { Object.assign(f, f.prev); delete f.prev; return; }
  f.prev = { x: f.x, y: f.y, w: f.w, h: f.h }; Object.assign(f, { x: 0, y: 0, w: 1, h: (RH - taskH()) / RH });
}

// ---------------------------------------------------------------- drawing one window
function fitText(c, s, max) { if (c.measureText(s).width <= max) return s; while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
function drawWindow(c, r, o) {
  const style = o.style || termOpt('tWin'), TB = titleH(), g = MX.g, out = { bar: { x: r.x, y: r.y, w: r.w, h: TB } };
  c.font = `600 ${RW < 760 ? 11 : 11.5}px ${MONO}`; c.textBaseline = 'middle';
  if (style === 'mac') {
    c.fillStyle = 'rgba(0,0,0,.45)'; rrect(c, r.x + 3, r.y + 8, r.w, r.h, 10); c.fill();
    c.fillStyle = 'rgba(10,11,13,.93)'; rrect(c, r.x, r.y, r.w, r.h, 9); c.fill();
    c.save(); rrect(c, r.x, r.y, r.w, r.h, 9); c.clip();
    const bar = c.createLinearGradient(0, r.y, 0, r.y + TB); bar.addColorStop(0, '#34363c'); bar.addColorStop(1, '#26282d'); c.fillStyle = bar; c.fillRect(r.x, r.y, r.w, TB);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(r.x, r.y + TB - 1, r.w, 1); c.restore();
    c.strokeStyle = o.focus ? `rgba(${g},.55)` : 'rgba(255,255,255,.13)'; c.lineWidth = 1; rrect(c, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 9); c.stroke();
    const cy = r.y + TB / 2;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.fillStyle = o.focus ? col : '#4a4c52'; c.beginPath(); c.arc(r.x + 14 + i * 18, cy, 5.5, 0, 7); c.fill(); });
    out.min = { x: r.x + 4, y: r.y, w: 40, h: TB }; out.max = { x: r.x + 41, y: r.y, w: 18, h: TB };
    c.fillStyle = o.warn ? '#ff6b6b' : o.focus ? '#d6d9e0' : '#8a8d96'; c.textAlign = 'center';
    const tl = r.x + 64, tr = r.x + r.w - 8, tc = Math.max(r.x + r.w / 2, tl + Math.min(c.measureText(o.title).width, tr - tl) / 2);
    c.fillText(fitText(c, o.title, tr - tl), Math.min(tc, tr - Math.min(c.measureText(o.title).width, tr - tl) / 2), cy + 0.5); c.textAlign = 'left';
    out.body = { x: r.x + 1, y: r.y + TB, w: r.w - 2, h: r.h - TB - 1 };
  } else if (style === 'tmux') {
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(r.x + 4, r.y + 6, r.w, r.h);
    c.fillStyle = 'rgba(0,0,0,.92)'; c.fillRect(r.x, r.y, r.w, r.h);
    c.fillStyle = o.warn ? '#ff3b3b' : o.focus ? `rgb(${g})` : `rgba(${MX.dim},.75)`; c.fillRect(r.x, r.y, r.w, TB);
    c.strokeStyle = o.focus ? `rgb(${g})` : `rgba(${MX.dim},.9)`; c.lineWidth = 1; c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    c.fillStyle = '#000'; c.fillText(fitText(c, `[${o.num}] ${o.title}`, r.w - 62), r.x + 8, r.y + TB / 2 + 0.5);
    c.fillText('_', r.x + r.w - 44, r.y + TB / 2 - 2); c.strokeStyle = '#000'; c.strokeRect(r.x + r.w - 20.5, r.y + TB / 2 - 5.5, 10, 10);
    out.min = { x: r.x + r.w - 52, y: r.y, w: 24, h: TB }; out.max = { x: r.x + r.w - 27, y: r.y, w: 25, h: TB };
    out.body = { x: r.x + 1, y: r.y + TB, w: r.w - 2, h: r.h - TB - 1 };
  } else { // retro: double line border, title in brackets
    c.fillStyle = 'rgba(0,0,0,.93)'; c.fillRect(r.x, r.y, r.w, r.h);
    c.strokeStyle = o.warn ? '#ff6b6b' : o.focus ? `rgb(${g})` : `rgba(${MX.dim},.95)`; c.lineWidth = 1.5;
    c.strokeRect(r.x + 2, r.y + TB / 2, r.w - 4, r.h - TB / 2 - 2); c.strokeRect(r.x + 6, r.y + TB / 2 + 4, r.w - 12, r.h - TB / 2 - 10);
    const tt = ` ${fitText(c, o.title, r.w - 120)} `, tw = c.measureText(`[${tt}]`).width;
    c.fillStyle = '#000'; c.fillRect(r.x + 12, r.y + 2, tw + 6, TB - 4); c.fillStyle = o.warn ? '#ff6b6b' : `rgb(${o.focus ? MX.hot : g})`; c.fillText(`[${tt}]`, r.x + 15, r.y + TB / 2);
    c.fillStyle = '#000'; c.fillRect(r.x + r.w - 62, r.y + 2, 52, TB - 4); c.fillStyle = `rgb(${g})`; c.fillText('[_][■]', r.x + r.w - 60, r.y + TB / 2);
    out.min = { x: r.x + r.w - 64, y: r.y, w: 26, h: TB }; out.max = { x: r.x + r.w - 38, y: r.y, w: 28, h: TB };
    out.body = { x: r.x + 8, y: r.y + TB + 4, w: r.w - 16, h: r.h - TB - 12 };
  }
  // resize grip in the bottom-right corner
  const gx = r.x + r.w, gy = r.y + r.h; c.strokeStyle = `rgba(${g},${o.focus ? 0.8 : 0.4})`; c.lineWidth = 1.2;
  for (const k of [5, 9, 13]) { c.beginPath(); c.moveTo(gx - k - 2, gy - 3); c.lineTo(gx - 3, gy - k - 2); c.stroke(); }
  out.grip = { x: gx - 26, y: gy - 26, w: 30, h: 30 };
  c.textBaseline = 'top';
  return out;
}
// typed-out text lines inside a window
function termText(c, B, lines, t) {
  const fs = Math.max(10, Math.min(13, B.w / 20)), lh = fs * 1.4, fit = Math.max(1, Math.floor((B.h - 12) / lh) - 1);
  c.font = `600 ${fs}px ${MONO}`; c.textBaseline = 'top';
  const shown = Math.min(lines.length, Math.floor((t * 3) % (lines.length + 8)) + 1), L = lines.slice(0, shown).slice(-fit);
  L.forEach((l, i) => { c.fillStyle = l.startsWith('!') ? '#ff6b6b' : `rgb(${MX.g})`; c.fillText(fitText(c, l.replace(/^!/, ''), B.w - 16), B.x + 8, B.y + 8 + i * lh); });
  if (Math.sin(t * 5) > 0) { c.fillStyle = `rgb(${MX.g})`; c.fillRect(B.x + 8, B.y + 8 + L.length * lh, fs * 0.6, fs); }
}
const tankFile = (T) => tankName(T).toLowerCase().replace(/\s+/g, '_');

// ---------------------------------------------------------------- the whole scene
const TW = { lay: [], tabs: [], drag: null, press: null, hover: null, lastBar: { id: null, t: 0 } };
function drawServerRoom(t) {
  const c = rctx, dpr = DPR_R(), w = RW, h = RH; if (!w) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  Object.assign(MX, TERM_THEMES[termOpt('tTheme')]);
  roomHits = [];
  drawTermBg(c, w, h, t);
  const S = termState(), vis = S.wz.filter((id) => !S.win[id].min), front = vis[vis.length - 1], ids = termIds();
  TW.lay = [];
  for (const id of S.wz) {
    const f = S.win[id]; if (f.min) continue;
    const r = winRect(f), T = G.tanks.find((x) => x.id === id), num = ids.indexOf(id), focus = id === front;
    if (T) {
      const nf = fishIn(T).length, warn = T.dirt > 60;
      const title = warn ? `! ${tankFile(T)} — eau sale` : `${tankFile(T)} — ${nf} poisson${nf > 1 ? 's' : ''}${eggsIn(T).length ? ' + œuf' : ''}`;
      const L = drawWindow(c, r, { title, num, focus, warn }), B = L.body, hov = TW.hover?.id === id && TW.hover.part === 'body';
      c.save(); c.beginPath(); c.rect(B.x, B.y, B.w, B.h); c.clip();
      const a = TANK_INFO[T.type].aspect, pad = 8, tw = Math.min(B.w - pad * 2, (B.h - pad * 2) * a), th = tw / a;
      if (tw > 24) {
        const tx = B.x + (B.w - tw) / 2, ty = B.y + (B.h - th) / 2, k = tw / WW, wc = look(T).water[0];
        const gl = c.createRadialGradient(tx + tw / 2, ty + th / 2, tw * 0.2, tx + tw / 2, ty + th / 2, Math.max(B.w, B.h) * 0.7);
        gl.addColorStop(0, `rgba(${wc.join(',')},.3)`); gl.addColorStop(1, `rgba(${wc.join(',')},0)`); c.fillStyle = gl; c.fillRect(B.x, B.y, B.w, B.h);
        c.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
        drawTankWorld(c, T, t, { k, fs: 3.4 / k, mini: true, hover: hov });
      }
      c.restore();
      if (hov) { c.strokeStyle = `rgba(${MX.g},.8)`; c.lineWidth = 2; c.strokeRect(B.x + 1, B.y + 1, B.w - 2, B.h - 2); }
      TW.lay.push({ id, r, ...L });
    } else if (id === 'sys') {
      const L = drawWindow(c, r, { title: 'root@aquarium: ~', num, focus });
      const worst = Math.max(0, ...G.tanks.map((x) => x.dirt));
      termText(c, L.body, ['$ ls /aquariums | wc -l', ` ${G.tanks.length}`, '$ poissons --count', ` ${G.fish.length}`, '$ eau --check', worst > 60 ? '!ATTENTION eau sale' : ` OK ${Math.round(100 - worst)}%`, '$ octets', ` ${fmt(G.octets)}`, '$ oeufs', ` ${G.eggs.length} en couveuse`], t);
      TW.lay.push({ id, r, ...L });
    } else {
      const L = drawWindow(c, r, { title: 'photos.log', num, focus });
      const ph = [...G.wall].reverse().slice(0, 12).map((p) => `> ${p.name.slice(0, 10).padEnd(11)}${RARITIES[SPECIES_BY_ID[p.sp]?.r]?.name || ''}`);
      termText(c, L.body, ph.length ? ph : ['> aucune photo', '> prends tes poissons', '  en photo !'], t + 1.7);
      TW.lay.push({ id, r, ...L });
    }
  }
  drawTaskbar(c, w, h, S, front);
  termFx(c, w, h, t);
}
function tabLabel(id, i) { if (id === 'sys') return `${i}:stats`; if (id === 'log') return `${i}:photos`; const T = G.tanks.find((x) => x.id === id); return `${i}:${T ? tankFile(T) : '?'}`; }
// the bottom bar: one tab per window, like tmux
function drawTaskbar(c, w, h, S, front) {
  const H = taskH(), y = h - H, ids = termIds();
  c.fillStyle = 'rgba(0,0,0,.88)'; c.fillRect(0, y, w, H); c.fillStyle = `rgba(${MX.g},.55)`; c.fillRect(0, y, w, 1);
  c.font = `600 ${w < 760 ? 11 : 12}px ${MONO}`; c.textBaseline = 'middle';
  const clock = w >= 520 ? new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  const head = w >= 760 ? '[aquarium] ' : '', canNew = G.tanks.length < MAX_TANKS, newW = canNew ? c.measureText('+ nouveau').width + 14 : 0;
  let x = 8; c.fillStyle = `rgba(${MX.g},.7)`; c.fillText(head, x, y + H / 2 + 0.5); x += c.measureText(head).width;
  const right = w - 8 - (clock ? c.measureText(clock).width + 12 : 0) - (canNew ? newW + 8 : 0);
  const labels = ids.map(tabLabel), nat = labels.map((l) => c.measureText(l).width + 18), tot = nat.reduce((a, b) => a + b, 0), sc = Math.min(1, (right - x) / tot);
  TW.tabs = [];
  ids.forEach((id, i) => {
    const tw = nat[i] * sc, f = S.win[id], on = id === front;
    if (on) { c.fillStyle = `rgb(${MX.g})`; c.fillRect(x, y + 5, tw - 4, H - 10); }
    c.fillStyle = on ? '#000' : `rgba(${MX.g},${f.min ? 0.4 : 0.9})`; c.fillText(fitText(c, labels[i] + (f.min ? '-' : on ? '*' : ''), tw - 12), x + 5, y + H / 2 + 0.5);
    TW.tabs.push({ id, x, y, w: tw, h: H }); x += tw;
  });
  if (canNew) { const nx = right + 4; c.strokeStyle = `rgba(${MX.g},.6)`; c.setLineDash([3, 3]); c.strokeRect(nx + 0.5, y + 5.5, newW - 1, H - 11); c.setLineDash([]); c.fillStyle = `rgb(${MX.g})`; c.fillText('+ nouveau', nx + 7, y + H / 2 + 0.5); TW.tabs.push({ id: 'new', x: nx, y, w: newW, h: H }); }
  if (clock) { c.fillStyle = `rgba(${MX.g},.75)`; c.textAlign = 'right'; c.fillText(clock, w - 8, y + H / 2 + 0.5); c.textAlign = 'left'; }
  c.textBaseline = 'top';
}

// ---------------------------------------------------------------- moving windows with mouse or finger
const inR = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function termHit(x, y) {
  for (const tb of TW.tabs) if (inR(tb, x, y)) return { id: tb.id, part: tb.id === 'new' ? 'new' : 'tab' };
  for (let i = TW.lay.length - 1; i >= 0; i--) {
    const L = TW.lay[i];
    if (inR(L.min, x, y)) return { id: L.id, part: 'min' };
    if (inR(L.max, x, y)) return { id: L.id, part: 'max' };
    if (inR(L.grip, x, y)) return { id: L.id, part: 'grip' };
    if (inR(L.bar, x, y)) return { id: L.id, part: 'bar' };
    if (inR(L.r, x, y)) return { id: L.id, part: 'body' };
  }
  return null;
}
const isTerm = () => typeof G !== 'undefined' && !!G && view === 'room' && roomNow().scene === 'matrix';
const evXY = (ev) => { const r = rcv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
// a finger on a title bar or a corner drags the window instead of scrolling the page
rcv.addEventListener('touchstart', (ev) => {
  if (!isTerm() || ev.touches.length !== 1) return;
  const h = termHit(...evXY(ev.touches[0])); if (h && (h.part === 'bar' || h.part === 'grip')) ev.preventDefault();
}, { passive: false });
rcv.addEventListener('pointerdown', (ev) => {
  if (!isTerm()) return;
  const [x, y] = evXY(ev), h = termHit(x, y); if (!h) return;
  const S = termState();
  if (h.part === 'bar' || h.part === 'grip') {
    termFront(S, h.id);
    TW.drag = { id: h.id, part: h.part, x0: x, y0: y, f0: { ...S.win[h.id] }, moved: false };
    try { rcv.setPointerCapture(ev.pointerId); } catch {}
  } else TW.press = h;
});
rcv.addEventListener('pointermove', (ev) => {
  if (!isTerm()) return;
  const [x, y] = evXY(ev), D = TW.drag;
  if (D) {
    const dx = x - D.x0, dy = y - D.y0; if (Math.abs(dx) + Math.abs(dy) > 4) D.moved = true;
    if (!D.moved) return;
    const f = termState().win[D.id]; delete f.prev;
    if (D.part === 'bar') { f.x = D.f0.x + dx / RW; f.y = D.f0.y + dy / RH; }
    else { f.w = Math.max(TERM_MINW / RW, D.f0.w + dx / RW); f.h = Math.max(TERM_MINH / RH, D.f0.h + dy / RH); }
    rcv.style.cursor = D.part === 'bar' ? 'grabbing' : 'nwse-resize'; return;
  }
  const h = termHit(x, y); TW.hover = h;
  rcv.style.cursor = !h ? '' : h.part === 'bar' ? 'grab' : h.part === 'grip' ? 'nwse-resize' : (h.part === 'body' && !G.tanks.some((T) => T.id === h.id)) ? 'default' : 'pointer';
});
rcv.addEventListener('pointerleave', () => { TW.hover = null; });
rcv.addEventListener('pointercancel', () => { TW.drag = null; TW.press = null; });
rcv.addEventListener('pointerup', (ev) => {
  if (!isTerm()) return;
  const S = termState(), D = TW.drag; TW.drag = null;
  if (D) {
    if (!D.moved && D.part === 'bar') { // double tap on the title bar: full screen / back
      const n2 = performance.now();
      if (TW.lastBar.id === D.id && n2 - TW.lastBar.t < 380) { termMax(S.win[D.id]); TW.lastBar.id = null; } else TW.lastBar = { id: D.id, t: n2 };
    }
    if (D.moved && !G.room.termHinted) { G.room.termHinted = true; HINT_MODE = null; }
    save(); return;
  }
  const P = TW.press; TW.press = null; if (!P) return;
  const h = termHit(...evXY(ev)); if (!h || h.id !== P.id || h.part !== P.part) return;
  if (h.part === 'new') { go('shop'); setTimeout(() => document.getElementById('shop-tanks')?.scrollIntoView({ behavior: 'smooth' }), 60); return; }
  const f = S.win[h.id];
  if (h.part === 'tab') { delete f.min; termFront(S, h.id); }
  else if (h.part === 'min') f.min = true;
  else if (h.part === 'max') { termMax(f); termFront(S, h.id); }
  else if (G.tanks.some((T) => T.id === h.id)) { G.cur = h.id; save(); go('aqua'); return; }
  else termFront(S, h.id);
  save();
});
document.addEventListener('click', (ev) => { if (ev.target.closest('#term-reset')) { termReset(); log('Fenêtres remises en place.'); } });

// the hint under the room changes with the scene
let HINT_MODE = null;
function setRoomHint(term) {
  const m = term ? (G.room.termHinted ? 'tx' : RW >= 760 ? 'td' : 'tm') : 'c'; if (m === HINT_MODE) return; HINT_MODE = m;
  const el = document.querySelector('.room-hint'); if (!el) return;
  el.textContent = m === 'c' ? 'Touche un aquarium pour t’en approcher' : m === 'td' ? 'Glisse une fenêtre par sa barre, agrandis-la par le coin · double-clic sur la barre = plein écran · clic sur un aquarium pour y aller' : m === 'tm' ? 'Glisse la barre pour déplacer, le coin pour agrandir' : '';
  el.closest('.room-wrap')?.classList.toggle('term', term);
}

// small preview for the room picker at sign-up (no game yet)
function drawServerPreview(c, w, h, t) {
  Object.assign(MX, TERM_THEMES[termOpt('tTheme')]);
  const keepW = RW, keepH = RH; RW = w; RH = h; // the helpers size things from the room canvas
  drawTermBg(c, w, h, t);
  const sys = { x: w * 0.04, y: h * 0.06, w: w * 0.3, h: h * 0.5 }, tank = { x: w * 0.38, y: h * 0.1, w: w * 0.56, h: h * 0.62 }, lg = { x: w * 0.06, y: h * 0.6, w: w * 0.34, h: h * 0.3 };
  const A = drawWindow(c, sys, { title: 'root@aquarium: ~', num: 0 }); termText(c, A.body, ['$ whoami', ' toi', '$ poissons --count', ' 0', '$ ./bienvenue.sh'], t);
  const C = drawWindow(c, lg, { title: 'photos.log', num: 1 }); termText(c, C.body, ['> aucune photo'], t + 1);
  const B = drawWindow(c, tank, { title: 'nouvel_aquarium', num: 2, focus: true }).body;
  c.setLineDash([5, 5]); c.strokeStyle = `rgba(${MX.g},.6)`; c.strokeRect(B.x + 12, B.y + 12, B.w - 24, B.h - 24); c.setLineDash([]);
  c.fillStyle = `rgb(${MX.g})`; c.font = `600 ${Math.max(10, w / 50)}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('ton aquarium ici', B.x + B.w / 2, B.y + B.h / 2 - 8); c.font = `500 ${Math.max(9, w / 64)}px ${MONO}`; c.fillStyle = `rgba(${MX.g},.7)`; c.fillText('déplace-le et agrandis-le où tu veux', B.x + B.w / 2, B.y + B.h / 2 + 12);
  c.textAlign = 'left'; c.textBaseline = 'top';
  termFx(c, w, h, t);
  RW = keepW; RH = keepH;
}
