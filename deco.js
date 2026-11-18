'use strict';
// ============ aquarium decorations: bought at the shop, placed on the sand ============
// every piece is drawn in the tank's world units, centred on x, standing on the sand line b
const DECOS = {
  bulleur:   { name: 'Bulleur', desc: 'Une pierre qui fait des colonnes de bulles.', price: 90, w: 70 },
  ancre:     { name: 'Ancre rouillée', desc: 'Tombée d’un vieux bateau de prod.', price: 120, w: 150 },
  disquette: { name: 'Disquette géante', desc: 'SAVE.EXE, 1,44 Mo de souvenirs.', price: 140, w: 150 },
  arche:     { name: 'Arche de pierre', desc: 'Les poissons adorent passer dessous.', price: 150, w: 270 },
  chateau:   { name: 'Château en ruine', desc: 'Un vrai château, avec son petit drapeau.', price: 180, w: 220 },
  plongeur:  { name: 'Petit plongeur', desc: 'Il fait des bulles avec son casque.', price: 200, w: 110 },
  coffre:    { name: 'Coffre au trésor', desc: 'Il s’ouvre tout seul et brille.', price: 240, w: 170 },
  clavier:   { name: 'Clavier englouti', desc: 'La touche Échap n’a jamais marché.', price: 260, w: 250 },
  manchot:   { name: 'Manchot ASCII', desc: 'Un pingouin en caractères, très calme.', price: 300, w: 140 },
  champi:    { name: 'Champignons lumineux', desc: 'Ils brillent doucement dans le noir.', price: 320, w: 160, glow: 1 },
  statue:    { name: 'Tête de statue', desc: 'Elle regarde les poissons passer.', price: 380, w: 150 },
  cristal:   { name: 'Cristaux néon', desc: 'Des cristaux qui changent de couleur.', price: 420, w: 160, glow: 1 },
  neon:      { name: 'Enseigne « 404 »', desc: 'Un néon rose qui grésille.', price: 500, w: 230, glow: 1 },
};
const MAX_DECO = 8;

function glowAt(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function stoneGrad(c, y0, y1, a = '#9aa0b4', b = '#4a4f63') { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

function drawDeco(c, kind, x, b, t, seed = 0) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const D = DECOS[kind];
  switch (kind) {
    case 'bulleur': {
      c.fillStyle = stoneGrad(c, b - 40, b, '#7d8396', '#3e4253'); rrect(c, x - 30, b - 34, 60, 38, 12); c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x - 18 + i * 9, b - 30, 3, 0, 7); c.fill(); }
      break;
    }
    case 'ancre': {
      c.strokeStyle = '#7a4a32'; c.lineWidth = 16;
      c.beginPath(); c.moveTo(x, b - 170); c.lineTo(x, b - 8); c.stroke();
      c.beginPath(); c.moveTo(x - 50, b - 140); c.lineTo(x + 50, b - 140); c.stroke();
      c.beginPath(); c.arc(x, b - 70, 64, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      c.lineWidth = 10; c.beginPath(); c.arc(x, b - 188, 18, 0, 7); c.stroke();
      c.fillStyle = '#7a4a32'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 62, b - 62); c.lineTo(x + s * 80, b - 88); c.lineTo(x + s * 50, b - 80); c.fill(); }
      c.strokeStyle = 'rgba(214,140,80,.45)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 4, b - 160); c.lineTo(x - 4, b - 20); c.stroke();
      break;
    }
    case 'disquette': {
      c.translate(x, b - 70); c.rotate(-0.18);
      c.fillStyle = '#2f56c9'; rrect(c, -70, -70, 140, 140, 10); c.fill();
      c.fillStyle = '#b9c0cc'; c.fillRect(-36, -70, 72, 46); c.fillStyle = '#2f56c9'; c.fillRect(8, -62, 16, 32);
      c.fillStyle = '#f4f1e8'; rrect(c, -52, 0, 104, 62, 6); c.fill();
      c.fillStyle = '#3a3550'; c.font = `800 20px ${MONO}`; c.textAlign = 'center'; c.fillText('SAVE.EXE', 0, 22); c.textAlign = 'left';
      c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-44, 40 + i * 10); c.lineTo(44, 40 + i * 10); c.stroke(); }
      break;
    }
    case 'arche': {
      c.fillStyle = stoneGrad(c, b - 190, b, '#a3a0b5', '#4b4860');
      c.beginPath(); c.moveTo(x - 135, b); c.bezierCurveTo(x - 140, b - 250, x + 140, b - 250, x + 135, b);
      c.lineTo(x + 75, b); c.bezierCurveTo(x + 78, b - 150, x - 78, b - 150, x - 75, b); c.closePath(); c.fill();
      const R = srand(11); c.fillStyle = 'rgba(120,190,110,.55)'; for (let i = 0; i < 18; i++) { const a = Math.PI + R() * Math.PI, r = 110 + R() * 40; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.95, b + Math.sin(a) * r * 1.15, 5 + R() * 6, 0, 7); c.fill(); }
      break;
    }
    case 'chateau': {
      c.fillStyle = stoneGrad(c, b - 230, b, '#b6b2c6', '#55526a');
      c.fillRect(x - 100, b - 120, 200, 120);
      for (const [tx, th] of [[-100, 190], [55, 230]]) { c.fillRect(x + tx, b - th, 46, th); for (let k = 0; k < 3; k++) c.fillRect(x + tx + k * 17, b - th - 16, 12, 16); }
      for (let k = 0; k < 6; k++) c.fillRect(x - 54 + k * 20, b - 136, 12, 16);
      c.fillStyle = '#14122a'; c.beginPath(); c.moveTo(x - 30, b); c.lineTo(x - 30, b - 60); c.arc(x, b - 60, 30, Math.PI, 0); c.lineTo(x + 30, b); c.fill();
      for (const wx of [x - 80, x + 75]) { c.beginPath(); c.moveTo(wx, b - 120); c.arc(wx + 3, b - 120, 6, Math.PI, 0); c.lineTo(wx + 9, b - 100); c.lineTo(wx - 3, b - 100); c.fill(); }
      c.strokeStyle = '#ddd'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 78, b - 246); c.lineTo(x + 78, b - 300); c.stroke();
      c.fillStyle = '#ff6fb1'; c.beginPath(); c.moveTo(x + 80, b - 300); for (let i = 0; i <= 6; i++) c.lineTo(x + 80 + i * 8, b - 296 + Math.sin(t * 4 + i) * 4 - i * 0.8); c.lineTo(x + 128, b - 276); for (let i = 6; i >= 0; i--) c.lineTo(x + 80 + i * 8, b - 276 + Math.sin(t * 4 + i) * 4 + 6); c.fill();
      break;
    }
    case 'plongeur': {
      c.fillStyle = '#d98b2b'; c.fillRect(x - 26, b - 92, 52, 70);
      c.fillStyle = '#6b4a2a'; c.fillRect(x - 22, b - 22, 18, 22); c.fillRect(x + 4, b - 22, 18, 22);
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, b - 118, 34, 0, 7); c.fill();
      c.fillStyle = '#27405e'; c.beginPath(); c.arc(x + 6, b - 118, 18, 0, 7); c.fill();
      c.fillStyle = 'rgba(180,230,255,.6)'; c.beginPath(); c.arc(x + 1, b - 124, 6, 0, 7); c.fill();
      c.strokeStyle = '#8a6a2a'; c.lineWidth = 4; c.beginPath(); c.arc(x + 6, b - 118, 18, 0, 7); c.stroke();
      c.fillStyle = '#d98b2b'; c.save(); c.translate(x + 30, b - 80); c.rotate(-0.6 + Math.sin(t * 2) * 0.25); c.fillRect(0, -8, 40, 16); c.restore();
      break;
    }
    case 'coffre': {
      const open = 0.25 + 0.25 * (0.5 + 0.5 * Math.sin(t * 0.7));
      glowAt(c, x, b - 70, 90, '255,210,100', 0.25 * open * 2);
      c.fillStyle = '#ffd166'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(x - 50 + i * 17, b - 72 - (i % 2) * 6, 9, 0, 7); c.fill(); }
      c.fillStyle = '#7b4a2b'; c.fillRect(x - 80, b - 70, 160, 70);
      c.fillStyle = '#d9a441'; c.fillRect(x - 80, b - 70, 160, 9); c.fillRect(x - 45, b - 70, 12, 70); c.fillRect(x + 33, b - 70, 12, 70);
      c.save(); c.translate(x - 80, b - 70); c.rotate(-open);
      c.fillStyle = '#8b5632'; c.beginPath(); c.moveTo(0, 0); c.lineTo(160, 0); c.lineTo(160, -26); c.quadraticCurveTo(80, -66, 0, -26); c.closePath(); c.fill();
      c.fillStyle = '#d9a441'; c.fillRect(35, -50, 12, 50); c.fillRect(113, -50, 12, 50); c.restore();
      c.fillStyle = '#ffe9a3'; c.fillRect(x - 8, b - 56, 16, 18);
      break;
    }
    case 'clavier': {
      c.translate(x, b - 40); c.rotate(0.08);
      c.fillStyle = '#2a2838'; rrect(c, -125, -40, 250, 80, 12); c.fill();
      const keys = 'QWERTYUIOPASDFGHJKL;ZXCVBNM,./';
      c.font = `800 14px ${MONO}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) { const kx = -112 + k * 23 + r * 6, ky = -30 + r * 22; c.fillStyle = (r * 10 + k) % 7 === 3 ? '#ff6fb1' : '#e6e3ef'; rrect(c, kx, ky, 19, 18, 4); c.fill(); c.fillStyle = '#4a4560'; c.fillText(keys[r * 10 + k], kx + 9.5, ky + 9.5); }
      c.fillStyle = '#e6e3ef'; rrect(c, -60, 36, 120, 12, 4); c.fill(); c.textAlign = 'left'; c.textBaseline = 'top';
      break;
    }
    case 'manchot': {
      const art = ['   .--.  ', '  |o_o | ', '  |:_/ | ', ' //   \\ \\', '(|     | )', "/'\\_   _/`\\", '\\___)=(___/'];
      c.font = `800 22px ${MONO}`; c.textBaseline = 'top';
      art.forEach((l, k) => { c.fillStyle = k === 2 || k === 6 ? '#ffc94d' : '#eef0ff'; c.fillText(l, x - 70, b - (art.length - k) * 22); });
      break;
    }
    case 'champi': {
      for (const [dx, h, r, hue] of [[-46, 70, 34, 190], [10, 100, 44, 320], [56, 50, 26, 160]]) {
        const a = 0.5 + 0.25 * Math.sin(t * 1.6 + dx);
        glowAt(c, x + dx, b - h, r * 2.6, `${hue === 320 ? '255,120,200' : hue === 190 ? '110,220,255' : '120,255,190'}`, 0.35 * a);
        c.fillStyle = '#e9e1f3'; rrect(c, x + dx - r * 0.22, b - h, r * 0.44, h, 6); c.fill();
        c.fillStyle = `hsl(${hue} 90% ${60 + a * 15}%)`; c.beginPath(); c.ellipse(x + dx, b - h, r, r * 0.6, 0, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.arc(x + dx + i * r * 0.45, b - h - r * 0.28 - (i ? 0 : 6), r * 0.1, 0, 7); c.fill(); }
      }
      break;
    }
    case 'statue': {
      c.fillStyle = stoneGrad(c, b - 220, b, '#8f8a7c', '#47433a');
      c.beginPath(); c.moveTo(x - 60, b); c.lineTo(x - 54, b - 160); c.quadraticCurveTo(x - 50, b - 220, x, b - 222); c.quadraticCurveTo(x + 50, b - 220, x + 52, b - 160); c.lineTo(x + 62, b); c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 44, b - 170, 34, 12); c.fillRect(x + 8, b - 170, 34, 12);
      c.fillStyle = '#6e695c'; c.beginPath(); c.moveTo(x - 4, b - 162); c.lineTo(x + 16, b - 100); c.lineTo(x - 12, b - 100); c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 26, b - 78, 52, 8);
      c.fillStyle = 'rgba(120,190,110,.6)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(x - 50 + i * 14, b - 214 + (i % 3) * 8, 9, 0, 7); c.fill(); }
      break;
    }
    case 'cristal': {
      const hue = (t * 25) % 360;
      glowAt(c, x, b - 70, 150, '180,130,255', 0.3);
      for (const [dx, h, w, a, dh] of [[-40, 120, 30, -0.3, 0], [0, 170, 38, 0.05, 60], [42, 110, 28, 0.35, 120], [-12, 80, 22, -0.1, 200]]) {
        c.save(); c.translate(x + dx, b); c.rotate(a);
        const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, `hsla(${hue + dh} 90% 75% / .95)`); g.addColorStop(1, `hsla(${hue + dh + 40} 90% 45% / .95)`);
        c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h * 0.8); c.lineTo(0, -h); c.lineTo(w / 2, -h * 0.8); c.lineTo(w / 2, 0); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-w / 2, -h * 0.8); c.lineTo(0, -h); c.lineTo(-w * 0.1, -h * 0.2); c.lineTo(-w / 2, 0); c.fill();
        c.restore();
      }
      break;
    }
    case 'neon': {
      const on = Math.sin(t * 13) + Math.sin(t * 7.3) > -1.4 ? 1 : 0.25;
      c.fillStyle = '#1b1626'; rrect(c, x - 110, b - 150, 220, 100, 14); c.fill();
      c.fillStyle = '#3a3150'; c.fillRect(x - 70, b - 50, 10, 50); c.fillRect(x + 60, b - 50, 10, 50);
      glowAt(c, x, b - 100, 160, '255,90,170', 0.35 * on);
      c.font = `900 64px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff5fa2'; c.shadowBlur = 24 * on; c.fillStyle = on > 0.5 ? '#ffd1e8' : '#7a3a5a'; c.fillText('404', x, b - 100);
      c.shadowBlur = 0; c.textAlign = 'left'; c.textBaseline = 'top';
      break;
    }
  }
  c.restore();
  return D;
}

// still picture of a decoration for the shop and the tray
function paintDeco(cv, kind) {
  const F = fitCanvas(cv); if (!F) return;
  const { c, w, h } = F;
  c.clearRect(0, 0, w, h);
  const wg = c.createLinearGradient(0, 0, 0, h); wg.addColorStop(0, '#16557e'); wg.addColorStop(1, '#0a2a46');
  c.fillStyle = wg; rrect(c, 0, 0, w, h, 12); c.fill();
  c.save(); rrect(c, 0, 0, w, h, 12); c.clip();
  const base = h * 0.84, k = Math.min(w * 0.72 / Math.max(DECOS[kind].w, 130), h * 0.68 / 250);
  c.fillStyle = '#d8b97c'; c.fillRect(0, base, w, h - base);
  c.translate(w / 2, base); c.scale(k, k);
  drawDeco(c, kind, 0, 4, 1.2);
  c.restore();
}
