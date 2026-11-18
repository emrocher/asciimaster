'use strict';
// ============ the "Matrix server room" scene: tanks racked in a server bay instead of a bedroom ============
const MX = { g: '0,255,90', dim: '0,140,50', hot: '200,255,210' };
const RAIN_CH = '01010110<>{}[]#$%&*+=ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ';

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
  c.fillStyle = 'rgba(0,6,2,.16)'; c.fillRect(0, 0, w, h);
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

// background: black room, rain, cables from the ceiling, glowing floor grid
function drawServerBackdrop(c, w, h, t, FY) {
  c.fillStyle = '#010402'; c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.55; c.drawImage(rainLayer(w, h, t), 0, 0, w, h); c.globalAlpha = 1;
  // ceiling: a cable tray and cables hanging down behind the rack
  c.fillStyle = '#0a120d'; c.fillRect(0, 0, w, h * 0.035); c.fillStyle = `rgba(${MX.g},.25)`; c.fillRect(0, h * 0.035, w, 1);
  for (let i = 0; i < 9; i++) {
    const x0 = w * (0.05 + i * 0.11), sag = h * (0.06 + hash(i, 4) * 0.08), x1 = x0 + w * (hash(i, 5) - 0.5) * 0.2;
    c.strokeStyle = i % 3 ? '#0d1a12' : '#12261a'; c.lineWidth = 3 + (i % 2); c.beginPath(); c.moveTo(x0, h * 0.03); c.quadraticCurveTo((x0 + x1) / 2, h * 0.03 + sag * 2, x1, h * 0.03); c.stroke();
  }
  // floor: a grid in perspective that slowly scrolls toward you
  const vp = { x: w / 2, y: FY - (h - FY) * 1.4 };
  const fg = c.createLinearGradient(0, FY, 0, h); fg.addColorStop(0, '#000'); fg.addColorStop(1, '#021208'); c.fillStyle = fg; c.fillRect(0, FY, w, h - FY);
  c.strokeStyle = `rgba(${MX.g},.35)`; c.lineWidth = 1;
  for (let x = -w; x <= w * 2; x += w / 14) { c.beginPath(); c.moveTo(vp.x + (x - vp.x) * (FY - vp.y) / (h - vp.y), FY); c.lineTo(x, h); c.stroke(); }
  for (let k = 0; k < 10; k++) { const z = 1 + ((k + (t * 0.6) % 1)) * 0.55, y = vp.y + (h - vp.y) / z; if (y < FY) continue; c.globalAlpha = Math.min(1, (y - FY) / (h - FY) + 0.2); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.globalAlpha = 1;
  c.fillStyle = `rgba(${MX.g},.5)`; c.fillRect(0, FY, w, 1.5);
  const hz = c.createLinearGradient(0, FY - 40, 0, FY + 30); hz.addColorStop(0, `rgba(${MX.g},0)`); hz.addColorStop(0.6, `rgba(${MX.g},.12)`); hz.addColorStop(1, `rgba(${MX.g},0)`); c.fillStyle = hz; c.fillRect(0, FY - 40, w, 70);
}

// one rack around all the bays, each bay a dark slot with rails, a label and status lights
function drawRack(c, bays, t, top) {
  if (!bays.length) return;
  const W = c.canvas.width / Math.min(2, devicePixelRatio || 1), x0 = Math.max(2, Math.min(...bays.map((b) => b.x)) - 26), x1 = Math.min(W - 2, Math.max(...bays.map((b) => b.x + b.w)) + 26);
  const y0 = Math.min(...bays.map((b) => b.y)) - 34, y1 = Math.max(...bays.map((b) => b.y + b.h)) + 16;
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x0 + 10, y1, x1 - x0 - 20, 14); // shadow on the floor
  const fr = c.createLinearGradient(x0, 0, x1, 0); fr.addColorStop(0, '#1b2420'); fr.addColorStop(0.5, '#0f1613'); fr.addColorStop(1, '#1b2420');
  c.fillStyle = fr; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = `rgba(${MX.g},.35)`; c.lineWidth = 1; c.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);
  for (const px of [x0 + 4, x1 - 16]) { c.fillStyle = '#26332c'; c.fillRect(px, y0 + 26, 12, y1 - y0 - 30); c.fillStyle = '#050806'; for (let y = y0 + 32; y < y1 - 8; y += 12) c.fillRect(px + 4, y, 4, 5); } // posts with holes
  // header strip with the rack name
  c.fillStyle = '#060b08'; c.fillRect(x0 + 1, y0 + 1, x1 - x0 - 2, 24);
  c.font = `600 12px ${MONO}`; c.textBaseline = 'middle'; c.fillStyle = `rgb(${MX.g})`;
  c.fillText(top, x0 + 12, y0 + 13);
  const blink = Math.sin(t * 6) > 0; c.fillStyle = blink ? `rgb(${MX.g})` : `rgba(${MX.g},.3)`; c.fillRect(x1 - 22, y0 + 9, 8, 8);
  for (const b of bays) {
    // the recessed slot
    c.fillStyle = '#000'; c.fillRect(b.x, b.y, b.w, b.h);
    const ins = c.createLinearGradient(0, b.y, 0, b.y + b.h); ins.addColorStop(0, 'rgba(0,255,90,.05)'); ins.addColorStop(1, 'rgba(0,255,90,.0)'); c.fillStyle = ins; c.fillRect(b.x, b.y, b.w, b.h);
    c.strokeStyle = '#2b3a32'; c.lineWidth = 2; c.strokeRect(b.x, b.y, b.w, b.h);
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(b.x, b.y, b.w, 8); // shadow from the slot above
    // bottom tray
    const tr = c.createLinearGradient(0, b.y + b.h - 10, 0, b.y + b.h + 6); tr.addColorStop(0, '#3a4a42'); tr.addColorStop(1, '#141c18'); c.fillStyle = tr; c.fillRect(b.x - 6, b.y + b.h - 4, b.w + 12, 10);
    c.fillStyle = `rgba(${MX.g},.55)`; c.fillRect(b.x - 6, b.y + b.h - 4, b.w + 12, 1);
    // label and status lights
    c.font = `600 ${b.small ? 9 : 10}px ${MONO}`; c.fillStyle = `rgba(${MX.g},.75)`; c.textBaseline = 'middle';
    c.fillText(b.label, b.x + 6, b.y + b.h + 14);
    b.leds.forEach((col, i) => { const on = col !== 'off' && (col !== 'red' || Math.sin(t * 8 + i) > 0); c.fillStyle = on ? { green: `rgb(${MX.g})`, amber: '#ffb020', red: '#ff3b3b', off: '#13201a' }[col] : '#13201a'; c.fillRect(b.x + b.w - 12 - i * 9, b.y + 12, 6, 6); });
  }
  c.textBaseline = 'top';
}

// side screens: a status terminal (where the window was) and a photo log (where the cork board was)
function drawTerminalPanel(c, r, lines, t, title) {
  c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(r.x + 6, r.y + 8, r.w, r.h);
  c.fillStyle = '#0a110d'; c.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
  c.fillStyle = '#000'; c.fillRect(r.x, r.y, r.w, r.h);
  c.strokeStyle = `rgba(${MX.g},.4)`; c.lineWidth = 1; c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  const fs = Math.max(9, Math.min(13, r.w / 22)); c.font = `600 ${fs}px ${MONO}`; c.textBaseline = 'top';
  c.fillStyle = `rgba(${MX.g},.55)`; c.fillText(title, r.x + 8, r.y + 6);
  c.fillStyle = `rgba(${MX.g},.25)`; c.fillRect(r.x + 8, r.y + 8 + fs, r.w - 16, 1);
  const shown = Math.floor(((t * 3) % (lines.length + 6)));
  lines.slice(0, Math.min(lines.length, shown + 1)).forEach((l, i) => { c.fillStyle = l.startsWith('!') ? '#ff6b6b' : `rgb(${MX.g})`; c.fillText(l.replace(/^!/, ''), r.x + 8, r.y + 14 + fs * (1.35 * i + 1.1), r.w - 16); });
  if (Math.sin(t * 5) > 0) { const y = r.y + 14 + fs * (1.35 * Math.min(lines.length, shown + 1) + 1.1); c.fillRect(r.x + 8, y, fs * 0.6, fs); }
  for (let y = r.y; y < r.y + r.h; y += 3) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(r.x, y, r.w, 1); } // scanlines
}

function drawServerRoom(t) {
  const c = rctx, dpr = DPR_R(), w = RW, h = RH; if (!w) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const L = roomLayout(), FY = L.floorY;
  drawServerBackdrop(c, w, h, t, FY);
  // side screens
  const left = L.desk ? { x: w * 0.035, y: h * 0.14, w: w * 0.165, h: h * 0.38 } : { x: w * 0.05, y: h * 0.07, w: w * 0.42, h: h * 0.17 };
  const right = L.desk ? { x: w * 0.8, y: h * 0.14, w: w * 0.165, h: h * 0.38 } : { x: w * 0.53, y: h * 0.07, w: w * 0.42, h: h * 0.17 };
  const nf = G.fish.length, worst = Math.max(...G.tanks.map((T) => T.dirt));
  const stat = [`$ uptime`, ` ${fmtAge(now() - Math.min(now(), ...G.fish.map((f) => f.born || now())))}`.slice(0, 22), `$ ls /tanks | wc -l`, ` ${G.tanks.length}`, `$ fish --count`, ` ${nf}`, `$ water --check`, worst > 60 ? '!WARN eau sale' : ` OK ${Math.round(100 - worst)}%`, `$ octets`, ` ${fmt(G.octets)}`];
  drawTerminalPanel(c, left, L.desk ? stat : stat.slice(4), t, 'root@aquarium:~');
  const ph = [...G.wall].reverse().slice(0, 8).map((p) => `> ${p.name.slice(0, 10).padEnd(11)}${RARITIES[SPECIES_BY_ID[p.sp]?.r]?.name || ''}`);
  drawTerminalPanel(c, right, ph.length ? (L.desk ? ph : ph.slice(0, 3)) : ['> aucune photo'], t + 1.7, 'photos.log');
  // bays: one per slot, around the tank
  const bays = L.slots.map((s, i) => {
    const T = G.tanks[i], led = !T ? ['off', 'off'] : [T.dirt > 60 ? 'red' : T.dirt > 30 ? 'amber' : 'green', eggsIn(T).length ? 'amber' : fishIn(T).length ? 'green' : 'off', 'green'];
    return { x: s.x - 4, y: s.bottom - s.hmax - 8, w: s.w + 8, h: s.hmax + 8, small: !L.desk, leds: led, label: i > G.tanks.length ? `aqua${i} [vide]` : T ? `${tankName(T).toLowerCase().replace(/\s+/g, '_').slice(0, L.desk ? 16 : 10)} · ${fishIn(T).length} poisson${fishIn(T).length > 1 ? 's' : ''}${eggsIn(T).length ? ' +œuf' : ''}` : `aqua${i} [libre]` };
  });
  drawRack(c, bays, t, `AQUA-RACK // ${G.tanks.length}/${MAX_TANKS} EN LIGNE`);
  // tanks in their bays
  roomHits = [];
  L.slots.forEach((s, i) => {
    const T = G.tanks[i], b = bays[i];
    if (!T && i > G.tanks.length) { c.fillStyle = `rgba(${MX.g},.18)`; c.font = `600 ${L.desk ? 11 : 10}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('// emplacement libre', b.x + b.w / 2, b.y + b.h / 2); c.textAlign = 'left'; c.textBaseline = 'top'; return; }
    if (!T) {
      c.setLineDash([5, 5]); c.strokeStyle = roomHover === 'add' ? `rgb(${MX.g})` : `rgba(${MX.g},.35)`; c.lineWidth = 1.5; c.strokeRect(b.x + 10, b.y + 14, b.w - 20, b.h - 24); c.setLineDash([]);
      c.fillStyle = `rgba(${MX.g},.8)`; c.font = `600 ${L.desk ? 13 : 11}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('+ mount aqua' + i, b.x + b.w / 2, b.y + b.h / 2); c.textAlign = 'left'; c.textBaseline = 'top';
      roomHits.push({ x: b.x, y: b.y, w: b.w, h: b.h, id: 'add' }); return;
    }
    const a = TANK_INFO[T.type].aspect, tw = Math.min(s.w, (s.hmax - 6) * a), th = tw / a, tx = s.x + (s.w - tw) / 2, ty = s.bottom - th - 2, k = tw / WW;
    const wc = look(T).water[0], gl = c.createRadialGradient(tx + tw / 2, ty + th / 2, tw * 0.2, tx + tw / 2, ty + th / 2, tw * 0.8);
    gl.addColorStop(0, `rgba(${wc.join(',')},.35)`); gl.addColorStop(1, `rgba(${wc.join(',')},0)`); c.fillStyle = gl; c.fillRect(b.x, b.y, b.w, b.h);
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
    drawTankWorld(c, T, t, { k, fs: 3.4 / k, mini: true, hover: roomHover === T.id });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (roomHover === T.id) { c.strokeStyle = `rgb(${MX.g})`; c.lineWidth = 2; c.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); }
    roomHits.push({ x: tx, y: ty, w: tw, h: th, id: T.id });
    if (T.dirt > 60) { c.font = `600 ${L.desk ? 11 : 10}px ${MONO}`; const msg = '! eau sale', mw = c.measureText(msg).width + 12; c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(b.x + b.w / 2 - mw / 2, ty + th * 0.4, mw, 18); c.fillStyle = '#ff6b6b'; c.textBaseline = 'middle'; c.fillText(msg, b.x + b.w / 2 - mw / 2 + 6, ty + th * 0.4 + 9); c.textBaseline = 'top'; }
  });
  // CRT feel: a green tint, scanlines, dark corners
  for (let y = 0; y < h; y += 4) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, y, w, 1); }
  const v = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h * 0.45, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
}

// small preview for the room picker (no game yet)
function drawServerPreview(c, w, h, t) {
  const FY = h * 0.8; drawServerBackdrop(c, w, h, t, FY);
  const bw = w * 0.2, bh = h * 0.24, bays = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) bays.push({ x: w * 0.19 + i * (bw + 14), y: h * 0.18 + r * (bh + 30), w: bw, h: bh, small: true, leds: i + r ? ['off', 'off'] : ['green', 'green'], label: `aqua${r * 3 + i}` });
  drawRack(c, bays, t, 'AQUA-RACK // 0/6');
  c.setLineDash([5, 5]); c.strokeStyle = `rgba(${MX.g},.6)`; c.strokeRect(bays[0].x + 8, bays[0].y + 12, bays[0].w - 16, bays[0].h - 20); c.setLineDash([]);
  c.fillStyle = `rgb(${MX.g})`; c.font = `600 ${Math.max(9, w / 60)}px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ton aquarium ici', bays[0].x + bays[0].w / 2, bays[0].y + bays[0].h / 2); c.textAlign = 'left'; c.textBaseline = 'top';
}
