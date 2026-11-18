'use strict';
// ============ styles: how a tank looks (skins) and how the bedroom looks ============

// the default look of each kind of tank
const BASE_LOOK = {
  bocal:    { water: [[22, 92, 128], [6, 32, 56]], sand: ['#d8b97c', '#8a6a3c'], frame: ['#cfd8e4', '#ffffff'], led: '170,220,255', shaft: '170,220,255', plant: null, rock: ['#8a90a6', '#3d4256'], glass: '215,238,255', bloom: 0.32 },
  terminal: { water: [[8, 56, 34], [1, 14, 8]], sand: ['#1f5a33', '#0a2013'], frame: ['#1d2622', '#33463d'], led: '93,255,138', shaft: '90,255,140', plant: { h: 140, s: 55, spread: 0 }, rock: ['#2c4a3a', '#0e1d15'], glass: '200,255,220', bloom: 0.32, sandText: '01' },
  recif:    { water: [[14, 88, 136], [3, 24, 58]], sand: ['#ecd29c', '#a07d47'], frame: ['#e8eef5', '#b9c4d2'], led: '220,240,255', shaft: '170,220,255', plant: null, rock: ['#8a90a6', '#3d4256'], glass: '215,238,255', bloom: 0.32 },
  abysse:   { water: [[16, 12, 44], [2, 1, 8]], sand: ['#2a2442', '#0e0b19'], frame: ['#0f0c18', '#2a2340'], led: '170,120,255', shaft: null, plant: { h: 270, s: 60, l: 6, spread: 0.3, glow: 1 }, rock: ['#3a3156', '#16122a'], glass: '190,170,255', bloom: 0.55 },
};

// skins bought at the shop, usable on any tank
const TANK_SKINS = {
  classique: { name: 'Classique', desc: 'Le style d’origine de l’aquarium.', price: 0, rar: 'C' },
  lagon:     { name: 'Lagon turquoise', desc: 'Eau claire, sable blanc, lumière de vacances.', price: 400, rar: 'R',
    water: [[34, 170, 186], [8, 78, 118]], sand: ['#fff4dc', '#d9c49a'], frame: ['#f4fbff', '#ffffff'], led: '255,244,220', shaft: '220,255,255', plant: { h: 150, s: 60, spread: 0.3 }, rock: ['#d9d2c0', '#8a8270'], glass: '230,255,255', parts: 'bubbles' },
  banquise:  { name: 'Banquise', desc: 'Eau glacée et neige qui tombe doucement.', price: 700, rar: 'R',
    water: [[96, 168, 210], [28, 70, 118]], sand: ['#ffffff', '#c9dbe8'], frame: ['#e6f6ff', '#bcd8ea'], led: '235,250,255', shaft: '255,255,255', plant: { h: 195, s: 40, l: 22, spread: 0.1 }, rock: ['#e8f2fa', '#9fb8cc'], glass: '235,250,255', parts: 'snow' },
  matrix:    { name: 'Matrix', desc: 'Une pluie de 0 et de 1 qui coule dans l’eau.', price: 800, rar: 'E',
    water: [[0, 22, 8], [0, 0, 0]], sand: ['#04260f', '#000000'], frame: ['#000000', '#0b3a1a'], led: '0,255,90', shaft: '0,255,90', plant: { h: 130, s: 90, spread: 0 }, rock: ['#0b2a14', '#000'], glass: '120,255,160', bloom: 0.5, parts: 'rain', sandText: '01' },
  volcan:    { name: 'Volcan', desc: 'Eau rougeoyante et braises qui remontent.', price: 900, rar: 'E',
    water: [[74, 20, 10], [12, 2, 2]], sand: ['#2a1a16', '#0c0605'], frame: ['#1a0d0a', '#5a2414'], led: '255,120,40', shaft: '255,140,60', plant: { h: 15, s: 80, l: 4, spread: 0.15 }, rock: ['#3a2a26', '#120a08'], glass: '255,190,150', bloom: 0.5, parts: 'embers', lava: 1 },
  sakura:    { name: 'Sakura', desc: 'Eau rose et pétales de cerisier.', price: 900, rar: 'E',
    water: [[176, 96, 146], [70, 28, 72]], sand: ['#f6e1e8', '#c99aac'], frame: ['#7a4a35', '#a46c4b'], led: '255,205,230', shaft: '255,210,235', plant: { h: 330, s: 55, l: 6, spread: 0.2 }, rock: ['#b9a2aa', '#5e4a52'], glass: '255,220,240', parts: 'petals' },
  synthwave: { name: 'Synthwave', desc: 'Néons roses et grille rétro des années 80.', price: 1200, rar: 'E',
    water: [[86, 22, 120], [16, 4, 44]], sand: ['#2a0a3a', '#0a0214'], frame: ['#14062a', '#ff3fa4'], led: '255,63,164', shaft: '255,100,200', plant: { h: 190, s: 100, l: 8, spread: 0.1, glow: 1 }, rock: ['#3a1452', '#12041e'], glass: '255,150,230', bloom: 0.55, grid: 1 },
  abysse_ep: { name: 'Abysse épique', desc: 'Noir absolu, plantes bioluminescentes, plancton qui brille.', price: 1500, rar: 'E',
    water: [[18, 4, 44], [0, 0, 6]], sand: ['#1a1030', '#05030c'], frame: ['#120a24', '#5a1d8a'], led: '255,60,220', shaft: null, plant: { h: 290, s: 95, l: 10, spread: 0.6, glow: 1 }, rock: ['#2a1640', '#0a0414'], glass: '200,140,255', bloom: 0.75, parts: 'bio', glowSand: 1, abyss: 1 },
  galaxie:   { name: 'Galaxie', desc: 'L’aquarium devient un bout d’univers.', price: 2500, rar: 'L',
    water: [[30, 10, 62], [2, 0, 12]], sand: ['#20183a', '#05030c'], frame: ['#1a1530', '#7a6ae0'], led: '200,170,255', shaft: null, plant: { h: 250, s: 70, l: 8, spread: 0.5, glow: 1 }, rock: ['#2a2450', '#0a0818'], glass: '210,190,255', bloom: 0.6, parts: 'stars', nebula: 1, abyss: 1 },
  palais:    { name: 'Palais doré', desc: 'Cadre en or, eau ambrée, paillettes partout.', price: 3000, rar: 'L',
    water: [[118, 84, 26], [36, 22, 6]], sand: ['#ffe08a', '#b8862b'], frame: ['#b8901d', '#ffe58a'], led: '255,230,150', shaft: '255,230,160', plant: { h: 45, s: 80, l: 6, spread: 0.1 }, rock: ['#d9b45a', '#7a5a1a'], glass: '255,225,150', bloom: 0.45, parts: 'sparkle' },
};
function look(T) { const b = BASE_LOOK[T.type], s = TANK_SKINS[T.skin] || TANK_SKINS.classique; return { ...b, ...s, rar: s.rar }; }

// moving bits in the water, computed from time only (nothing to save)
function drawParticles(c, g, Lk, t, mini) {
  const top = g.surf, H = g.bot - g.surf, W = g.w, n = mini ? 18 : 46;
  if (Lk.nebula) {
    for (const [px, py, r, col] of [[0.3, 0.35, 0.35, '170,80,255'], [0.7, 0.55, 0.3, '255,80,180'], [0.5, 0.2, 0.25, '80,160,255']]) {
      const gx = W * px + Math.sin(t * 0.1 + px * 9) * 40, gy = top + H * py, gr = c.createRadialGradient(gx, gy, 0, gx, gy, W * r);
      gr.addColorStop(0, `rgba(${col},.22)`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr; c.fillRect(0, top, W, H);
    }
  }
  if (Lk.grid) {
    c.strokeStyle = 'rgba(255,63,164,.45)'; c.lineWidth = 2;
    for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(g.cx + i * 40, g.sand); c.lineTo(g.cx + i * 160, g.bot); c.stroke(); }
    for (let k = 0; k < 5; k++) { const y = g.sand + (g.bot - g.sand) * ((k + (t * 0.5) % 1) / 5) ** 1.6; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  }
  const P = Lk.parts; if (!P) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i, 11), b = hash(i, 23), sp = 0.5 + hash(i, 37);
    if (P === 'snow') { const y = top + ((b * H + t * 26 * sp) % H), x = a * W + Math.sin(t + i) * 14; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x, y, 3 + sp * 2, 0, 7); c.fill(); }
    else if (P === 'petals') { const y = top + ((b * H + t * 30 * sp) % H), x = a * W + Math.sin(t * 0.8 + i) * 30; c.save(); c.translate(x, y); c.rotate(t * sp + i); c.fillStyle = `hsla(${335 + a * 20} 90% ${78 + b * 10}% / .9)`; c.beginPath(); c.ellipse(0, 0, 9, 5, 0, 0, 7); c.fill(); c.restore(); }
    else if (P === 'embers') { const y = g.bot - ((b * H + t * 40 * sp) % H), x = a * W + Math.sin(t * 2 + i) * 8, al = 0.5 + 0.5 * Math.sin(t * 5 + i); c.fillStyle = `rgba(255,${120 + a * 100 | 0},40,${al})`; c.beginPath(); c.arc(x, y, 3 + sp, 0, 7); c.fill(); }
    else if (P === 'bio') { const x = (a * W + t * 8 * sp) % W, y = top + b * H + Math.sin(t * 0.6 + i) * 20, al = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i)); const gr = c.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, `hsla(${i % 2 ? 180 : 300} 100% 70% / ${al})`); gr.addColorStop(1, 'hsla(0 0% 0% / 0)'); c.fillStyle = gr; c.fillRect(x - 16, y - 16, 32, 32); }
    else if (P === 'stars') { const x = a * W, y = top + b * H, al = 0.3 + 0.7 * Math.abs(Math.sin(t * sp + i)); c.fillStyle = `rgba(255,255,255,${al})`; c.fillRect(x - 1.5, y - 1.5, 3, 3); if (i % 7 === 0) { c.fillRect(x - 7, y - 0.8, 14, 1.6); c.fillRect(x - 0.8, y - 7, 1.6, 14); } }
    else if (P === 'sparkle') { const x = a * W, y = top + b * H + Math.sin(t + i) * 10, al = Math.max(0, Math.sin(t * 2 * sp + i * 3)); c.fillStyle = `rgba(255,230,150,${al})`; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-5, -1, 10, 2); c.fillRect(-1, -5, 2, 10); c.restore(); }
    else if (P === 'bubbles') { const y = g.bot - ((b * H + t * 50 * sp) % H), x = a * W + Math.sin(t * 2 + y * 0.03) * 6; c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 2 + sp * 2, 0, 7); c.stroke(); }
    else if (P === 'rain' && !mini && i < 30) {
      c.font = `700 18px ${MONO}`; const x = Math.floor(a * W / 22) * 22, head = ((b * H + t * 120 * sp) % (H + 200));
      for (let k = 0; k < 9; k++) { const y = top + head - k * 20; if (y < top || y > g.bot) continue; c.fillStyle = k ? `rgba(0,255,90,${0.55 - k * 0.06})` : 'rgba(200,255,210,.95)'; c.fillText(hash(i, k + Math.floor(t * 6)) < 0.5 ? '0' : '1', x, y); }
    }
  }
}

// ---------------------------------------------------------------- the bedroom
const ROOM_OPTS = {
  scene: { label: 'Décor', opts: {
    chambre: { name: 'Chambre cosy', price: 0, sw: 'linear-gradient(#3d2c58 60%,#5a3d2b 60%)' },
    matrix:  { name: 'Terminal Matrix', price: 0, sw: 'repeating-linear-gradient(90deg,rgba(0,255,90,.55) 0 2px,transparent 2px 9px),#020a04' },
  } },
  wall: { label: 'Murs', opts: {
    violet: { name: 'Violet nuit', price: 0, sw: 'linear-gradient(#2c2145,#3d2c58)', c: ['#2c2145', '#3d2c58'], pat: 'stripes' },
    rose:   { name: 'Rose poudré', price: 300, sw: 'linear-gradient(#5a2f4f,#7a3d63)', c: ['#5a2f4f', '#7a3d63'], pat: 'stripes' },
    menthe: { name: 'Menthe', price: 300, sw: 'linear-gradient(#1f4a44,#2f6b60)', c: ['#1f4a44', '#2f6b60'], pat: 'stripes' },
    peche:  { name: 'Pêche', price: 300, sw: 'linear-gradient(#6b3b3b,#8a4e45)', c: ['#6b3b3b', '#8a4e45'], pat: 'none' },
    etoile: { name: 'Ciel étoilé', price: 500, sw: 'radial-gradient(circle at 30% 30%,#fff 0 1px,transparent 2px) 0 0/10px 10px,linear-gradient(#0d1430,#1d2350)', c: ['#0d1430', '#1d2350'], pat: 'stars' },
    fleurs: { name: 'Papier fleuri', price: 700, sw: 'radial-gradient(circle,#ff9cc9 0 2px,transparent 3px) 0 0/12px 12px,linear-gradient(#3a2a52,#4a3466)', c: ['#3a2a52', '#4a3466'], pat: 'flowers' },
    brique: { name: 'Briques', price: 600, sw: 'linear-gradient(#5a2e26,#6e3a2e)', c: ['#5a2e26', '#6e3a2e'], pat: 'bricks' },
  } },
  window: { label: 'Fenêtre', opts: {
    nuit:    { name: 'Nuit et lune', price: 0, sw: 'linear-gradient(#0d1638,#3b2f78)' },
    jour:    { name: 'Grand soleil', price: 300, sw: 'linear-gradient(#5ab4ff,#bfe6ff)' },
    coucher: { name: 'Coucher de soleil', price: 400, sw: 'linear-gradient(#3b1d5e,#ff6f6f,#ffc46b)' },
    pluie:   { name: 'Pluie', price: 500, sw: 'linear-gradient(#2a3448,#4a5568)' },
    ville:   { name: 'Ville la nuit', price: 700, sw: 'linear-gradient(#0b1026,#2a1d4a)' },
    aurore:  { name: 'Aurore boréale', price: 800, sw: 'linear-gradient(#061226,#1fbf8f,#7a4ad8)' },
    espace:  { name: 'Espace', price: 1000, sw: 'radial-gradient(circle at 70% 40%,#ffb36b 0 6px,transparent 7px),linear-gradient(#05030f,#1a0f3a)' },
  } },
  floor: { label: 'Sol', opts: {
    parquet:  { name: 'Parquet', price: 0, sw: 'linear-gradient(#5a3d2b,#2c1d14)', c: ['#5a3d2b', '#2c1d14'], pat: 'planks' },
    clair:    { name: 'Parquet clair', price: 250, sw: 'linear-gradient(#b08a5e,#7a5a3a)', c: ['#b08a5e', '#7a5a3a'], pat: 'planks' },
    moquette: { name: 'Moquette rose', price: 300, sw: 'linear-gradient(#a0567e,#6a3352)', c: ['#a0567e', '#6a3352'], pat: 'none' },
    beton:    { name: 'Béton ciré', price: 250, sw: 'linear-gradient(#5a5a64,#2e2e36)', c: ['#5a5a64', '#2e2e36'], pat: 'none' },
    damier:   { name: 'Damier', price: 500, sw: 'repeating-conic-gradient(#eee 0 25%,#333 0 50%) 0 0/14px 14px', c: ['#cfc6dc', '#8d84a0'], pat: 'checker' },
  } },
  lights: { label: 'Guirlande', opts: {
    multi:  { name: 'Multicolore', price: 0, sw: 'linear-gradient(90deg,#ffd166,#ff6fb1,#6fd8ff,#62f5b8)', hues: [45, 330, 190, 120] },
    chaud:  { name: 'Lumière chaude', price: 150, sw: 'linear-gradient(90deg,#ffd166,#ffb347)', hues: [42, 36] },
    rose:   { name: 'Rose bonbon', price: 150, sw: 'linear-gradient(90deg,#ff6fb1,#c86bff)', hues: [330, 290] },
    glace:  { name: 'Bleu glacé', price: 150, sw: 'linear-gradient(90deg,#6fd8ff,#b7f0ff)', hues: [190, 205] },
    arc:    { name: 'Arc-en-ciel animé', price: 400, sw: 'linear-gradient(90deg,red,orange,yellow,lime,cyan,violet)', hues: 'cycle' },
    aucune: { name: 'Pas de guirlande', price: 0, sw: 'linear-gradient(#333,#222)', hues: null },
  } },
  furniture: { label: 'Meubles', opts: {
    bois:  { name: 'Bois', price: 0, sw: 'linear-gradient(#a97752,#5a3a25)', c: ['#8a5d3d', '#5a3a25', '#a97752', '#e0b98c'] },
    blanc: { name: 'Blanc', price: 400, sw: 'linear-gradient(#f2eee8,#b9b3aa)', c: ['#e8e3dc', '#b9b3aa', '#ffffff', '#c9a96a'] },
    noir:  { name: 'Noir mat', price: 400, sw: 'linear-gradient(#3a3640,#141218)', c: ['#2a2730', '#141218', '#3e3a46', '#d4af37'] },
    rose:  { name: 'Rose pastel', price: 500, sw: 'linear-gradient(#f4b6cf,#c97ca0)', c: ['#eaa4c2', '#c27596', '#f8c8dc', '#ffffff'] },
    menthe:{ name: 'Menthe pastel', price: 500, sw: 'linear-gradient(#a8e6cf,#6fb59a)', c: ['#9ad8bf', '#62a88d', '#c0f0dc', '#ffffff'] },
  } },
  rug: { label: 'Tapis', opts: {
    rose:  { name: 'Rose', price: 0, sw: '#ff6fb1', col: '255,111,177' },
    bleu:  { name: 'Bleu', price: 150, sw: '#6fd8ff', col: '111,216,255' },
    or:    { name: 'Doré', price: 200, sw: '#ffd166', col: '255,209,102' },
    arc:   { name: 'Arc-en-ciel', price: 400, sw: 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)', col: 'arc' },
    aucun: { name: 'Pas de tapis', price: 0, sw: 'linear-gradient(#333,#222)', col: null },
  } },
};
// the terminal scene has its own options (for: 'matrix'); the others only change the bedroom
Object.assign(ROOM_OPTS, {
  tTheme: { label: 'Couleur', for: 'matrix', opts: {
    vert:   { name: 'Vert Matrix', price: 0, sw: 'linear-gradient(135deg,#020a04 55%,rgb(0,255,90) 55%)' },
    ambre:  { name: 'Ambre rétro', price: 200, sw: 'linear-gradient(135deg,#0a0600 55%,rgb(255,176,0) 55%)' },
    cyan:   { name: 'Cyan', price: 200, sw: 'linear-gradient(135deg,#00070b 55%,rgb(0,220,255) 55%)' },
    blanc:  { name: 'Blanc', price: 200, sw: 'linear-gradient(135deg,#08090b 55%,rgb(225,230,238) 55%)' },
    rose:   { name: 'Rose néon', price: 300, sw: 'linear-gradient(135deg,#0b0309 55%,rgb(255,111,177) 55%)' },
    violet: { name: 'Violet', price: 300, sw: 'linear-gradient(135deg,#06030c 55%,rgb(176,120,255) 55%)' },
  } },
  tBg: { label: 'Fond', for: 'matrix', opts: {
    pluie:   { name: 'Pluie de code', price: 0, sw: 'repeating-linear-gradient(90deg,rgba(0,255,90,.55) 0 2px,transparent 2px 9px),#020a04' },
    uni:     { name: 'Uni pointillé', price: 0, sw: 'radial-gradient(circle,rgba(0,255,90,.5) 0 1px,transparent 1.5px) 0 0/8px 8px,#020604' },
    grille:  { name: 'Horizon rétro', price: 400, sw: 'linear-gradient(#020604 45%,#3a8f5a 45%,#3a8f5a 48%,#000 48%)' },
    etoiles: { name: 'Hyper-espace', price: 500, sw: 'radial-gradient(circle at 30% 40%,#fff 0 1px,transparent 2px),radial-gradient(circle at 70% 60%,#9fffc0 0 1px,transparent 2px),#01030a' },
  } },
  tWin: { label: 'Fenêtres', for: 'matrix', opts: {
    mac:   { name: 'Pastilles', price: 0, sw: 'radial-gradient(circle at 20% 25%,#ff5f57 0 3px,transparent 4px),radial-gradient(circle at 45% 25%,#febc2e 0 3px,transparent 4px),radial-gradient(circle at 70% 25%,#28c840 0 3px,transparent 4px),linear-gradient(#2b2d33 45%,#0a0b0d 45%)' },
    tmux:  { name: 'tmux', price: 200, sw: 'linear-gradient(#00ff5a 35%,#000 35%)' },
    retro: { name: 'Rétro double trait', price: 300, sw: 'linear-gradient(#000,#000) center/64% 56% no-repeat,repeating-linear-gradient(0deg,#00ff5a 0 2px,#000 2px 4px)' },
  } },
  tFx: { label: 'Écran', for: 'matrix', opts: {
    crt:   { name: 'Cathodique', price: 0, sw: 'repeating-linear-gradient(#0a2 0 2px,#031 2px 4px)' },
    net:   { name: 'Net', price: 0, sw: '#062' },
    vieux: { name: 'Vieil écran', price: 300, sw: 'radial-gradient(circle,#0c4 20%,#000 85%)' },
  } },
});
const ROOM_DEFAULT = { tTheme: 'vert', tBg: 'pluie', tWin: 'mac', tFx: 'crt', scene: 'chambre', wall: 'violet', window: 'nuit', floor: 'parquet', lights: 'multi', furniture: 'bois', rug: 'rose' };
let ROOM_PREVIEW = null; // used by the first-visit room picker, before a game exists
const roomNow = () => ROOM_PREVIEW || (G && G.room) || ROOM_DEFAULT;
function roomOpt(cat) { const id = roomNow()[cat] || ROOM_DEFAULT[cat]; return ROOM_OPTS[cat].opts[id] || ROOM_OPTS[cat].opts[ROOM_DEFAULT[cat]]; }

function drawWallStyle(c, w, floorY, t) {
  const o = roomOpt('wall');
  const g = c.createLinearGradient(0, 0, 0, floorY); g.addColorStop(0, o.c[0]); g.addColorStop(1, o.c[1]);
  c.fillStyle = g; c.fillRect(0, 0, w, floorY);
  if (o.pat === 'stripes') { c.fillStyle = 'rgba(255,255,255,.022)'; for (let x = 0; x < w; x += 36) c.fillRect(x, 0, 16, floorY); }
  else if (o.pat === 'stars') { for (let i = 0; i < 90; i++) { const a = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + i)); c.fillStyle = `rgba(255,240,200,${a * 0.6})`; c.fillRect(hash(i, 3) * w, hash(i, 5) * floorY, 2, 2); } }
  else if (o.pat === 'flowers') { for (let y = 20, r = 0; y < floorY; y += 46, r++) for (let x = (r % 2) * 23 + 12; x < w; x += 46) { c.fillStyle = 'rgba(255,156,201,.16)'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,209,102,.25)'; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); } }
  else if (o.pat === 'bricks') { c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 2; for (let y = 0, r = 0; y < floorY; y += 26, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (r % 2) * 30; x < w; x += 60) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 26); c.stroke(); } } }
}
function drawFloorStyle(c, w, h, floorY) {
  const o = roomOpt('floor');
  const g = c.createLinearGradient(0, floorY, 0, h); g.addColorStop(0, o.c[0]); g.addColorStop(1, o.c[1]);
  c.fillStyle = g; c.fillRect(0, floorY, w, h - floorY);
  if (o.pat === 'planks') { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; for (let y = floorY + 14, r = 0; y < h; y += 16, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (r % 2) * 70; x < w; x += 140) { c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x, y); c.stroke(); } } }
  else if (o.pat === 'checker') { const s = 28; for (let y = floorY, r = 0; y < h; y += s * 0.6, r++) for (let x = 0, k = 0; x < w; x += s, k++) if ((r + k) % 2) { c.fillStyle = 'rgba(40,30,60,.55)'; c.fillRect(x, y, s, s * 0.6); } }
}
function drawWindowView(c, wn, t) {
  const id = roomNow().window || 'nuit', x = wn.x, y = wn.y, w = wn.w, h = wn.h;
  const sky = (stops) => { const g = c.createLinearGradient(0, y, 0, y + h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const stars = (n, a0 = 0.8) => { for (let i = 0; i < n; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + hash(i, 9)) + i)); c.fillStyle = `rgba(255,255,255,${a * a0})`; c.fillRect(x + hash(i, 1) * w, y + hash(i, 2) * h * 0.8, 1.6, 1.6); } };
  const disc = (cx, cy, r, col, glowCol) => { const g = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 4); g.addColorStop(0, `rgba(${glowCol},.35)`); g.addColorStop(1, `rgba(${glowCol},0)`); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); };
  const r = Math.min(w, h) * 0.11;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (id === 'nuit') { sky(['#0d1638', '#3b2f78']); stars(26); disc(x + w * 0.7, y + h * 0.25, r, '#fff3d6', '255,240,200'); c.fillStyle = '#e9d7b5'; c.beginPath(); c.arc(x + w * 0.7 - r * 0.35, y + h * 0.25 + r * 0.1, r * 0.18, 0, 7); c.fill(); }
  else if (id === 'jour') { sky(['#4aa8ff', '#bfe6ff']); disc(x + w * 0.72, y + h * 0.22, r * 1.1, '#fff6c2', '255,240,160'); c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const cx = x + ((hash(i, 4) * w + t * 6 * (1 + i * 0.3)) % (w + 60)) - 30, cy = y + h * (0.45 + i * 0.15); for (const [dx, rr] of [[-14, 10], [0, 14], [14, 10]]) { c.beginPath(); c.arc(cx + dx, cy, rr, 0, 7); c.fill(); } } }
  else if (id === 'coucher') { sky(['#3b1d5e', '#c2457a', '#ff9a6b', '#ffd27f']); disc(x + w * 0.5, y + h * 0.78, r * 1.6, '#ffe2a0', '255,200,120'); c.fillStyle = '#2a1a3a'; c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 8; i++) c.lineTo(x + i * w / 8, y + h * (0.86 + 0.06 * Math.sin(i * 1.7))); c.lineTo(x + w, y + h); c.fill(); }
  else if (id === 'pluie') { sky(['#232c3e', '#4a5568']); c.strokeStyle = 'rgba(190,210,240,.55)'; c.lineWidth = 1.2; for (let i = 0; i < 40; i++) { const px = x + hash(i, 1) * w, py = y + ((hash(i, 2) * h + t * 260) % h); c.beginPath(); c.moveTo(px, py); c.lineTo(px - 3, py + 10); c.stroke(); } }
  else if (id === 'ville') { sky(['#0b1026', '#2a1d4a']); stars(14, 0.5); disc(x + w * 0.2, y + h * 0.2, r * 0.7, '#fff3d6', '255,240,200'); for (let i = 0; i < 9; i++) { const bw = w / 9, bh = h * (0.3 + hash(i, 7) * 0.4), bx = x + i * bw; c.fillStyle = '#141029'; c.fillRect(bx, y + h - bh, bw - 2, bh); for (let wy = y + h - bh + 6; wy < y + h - 4; wy += 9) for (let wx = bx + 3; wx < bx + bw - 5; wx += 7) if (hash(Math.floor(wx), Math.floor(wy) + Math.floor(t / 4)) > 0.55) { c.fillStyle = 'rgba(255,214,120,.85)'; c.fillRect(wx, wy, 3, 4); } } }
  else if (id === 'aurore') { sky(['#030a1c', '#0b1f3a']); stars(20, 0.6); for (let k = 0; k < 3; k++) { const g = c.createLinearGradient(0, y, 0, y + h * 0.7); g.addColorStop(0, `hsla(${150 + k * 60} 90% 60% / 0)`); g.addColorStop(0.5, `hsla(${150 + k * 60} 90% 60% / .35)`); g.addColorStop(1, `hsla(${150 + k * 60} 90% 60% / 0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x, y + h * 0.2); for (let i = 0; i <= 20; i++) c.lineTo(x + i * w / 20, y + h * (0.25 + k * 0.1) + Math.sin(i * 0.6 + t * 0.6 + k) * h * 0.08); c.lineTo(x + w, y + h * 0.7); c.lineTo(x, y + h * 0.7); c.fill(); } c.fillStyle = '#0a1420'; c.beginPath(); c.moveTo(x, y + h); for (let i = 0; i <= 10; i++) c.lineTo(x + i * w / 10, y + h * (0.82 - (i % 2) * 0.08)); c.lineTo(x + w, y + h); c.fill(); }
  else if (id === 'espace') { sky(['#05030f', '#1a0f3a']); stars(40); disc(x + w * 0.68, y + h * 0.45, r * 1.5, '#ffb36b', '255,170,100'); c.strokeStyle = 'rgba(255,220,180,.7)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x + w * 0.68, y + h * 0.45, r * 2.6, r * 0.6, -0.3, 0, 7); c.stroke(); disc(x + w * 0.25, y + h * 0.75, r * 0.6, '#7ad0ff', '120,200,255'); const sx = x + ((t * 40) % (w * 2)) - w * 0.5; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(sx, y + h * 0.15); c.lineTo(sx - 30, y + h * 0.15 + 12); c.stroke(); }
  c.restore();
}
function lightHue(i, t) { const o = roomOpt('lights'); if (!o.hues) return null; if (o.hues === 'cycle') return (t * 60 + i * 30) % 360; return o.hues[i % o.hues.length]; }
function rugColor(t) { const o = roomOpt('rug'); if (!o.col) return null; return o.col === 'arc' ? `hsla(${(t * 30) % 360} 80% 60% / .2)` : `rgba(${o.col},.16)`; }
