// Drawing a card: frame by rarity, ASCII illustration, holographic layers. Pure HTML/SVG strings.
import { CARD, COLLECTION } from '../shared/catalog.js';
import { RARITY } from '../shared/rules.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// position of each card inside its collection: « 007/036 »
const NUM = {};
for (const col of Object.values(COLLECTION)) col.cards.forEach((c, i) => (NUM[c.id] = i + 1));
export const cardNo = (id) => { const c = CARD[id], col = COLLECTION[c.col]; return `${String(NUM[id]).padStart(3, '0')}/${String(col.cards.length).padStart(3, '0')}`; };

const CHARSET = { c: '{}();*&<>=+', man: '§0123456789', unix: '$/|>~-_.', p42: '42░▒▓·', algo: '<>=+-*/^', concept: 'λ01·:;' };

// the illustration: hand-drawn ASCII for legendary/mythic cards, a generated field of characters for the others
export function artSVG(card) {
  const col = COLLECTION[card.col], R = rng(hash(card.id)), rank = RARITY[card.r].rank, id = 'a' + hash(card.id).toString(36);
  const hue = (col.hue + Math.floor(R() * 40) - 20 + 360) % 360;
  if (card.art) {
    const lines = card.art.replace(/^\n/, '').split('\n');
    const w = Math.max(...lines.map((l) => [...l].length)), h = lines.length;
    const W = w * 6.02 + 12, H = h * 11 + 14;
    const fill = card.r === 'M' ? `url(#${id}g)` : 'var(--art-ink)';
    return `<svg class="art-svg hand" viewBox="0 0 ${W.toFixed(1)} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7ad9"/><stop offset=".35" stop-color="#ffe07a"/><stop offset=".65" stop-color="#7affd2"/><stop offset="1" stop-color="#8a9bff"/></linearGradient></defs>
      <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" fill="${fill}" xml:space="preserve">${lines.map((l, i) => `<text x="6" y="${12 + i * 11}">${esc(l)}</text>`).join('')}</g></svg>`;
  }
  // generated: a grid of characters whose density follows a few soft blobs, with the card glyph in the middle
  const cols = 30, rows = 17, set = CHARSET[card.col] || '01', blobs = [];
  for (let i = 0; i < 3 + rank; i++) blobs.push([R() * cols, R() * rows, 3 + R() * 7, R() < 0.5 ? 1 : -0.6]);
  const kind = Math.floor(R() * 3);
  let out = '';
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      let d = 0;
      for (const [bx, by, br, s] of blobs) d += s * Math.exp(-((x - bx) ** 2 / 2 + (y - by) ** 2 * 1.4) / (br * br));
      if (kind === 1) d += 0.35 * Math.sin((x + y * 1.7) / 3.1);
      if (kind === 2) d += 0.3 * Math.cos(Math.hypot(x - cols / 2, (y - rows / 2) * 1.8) / 2.2);
      line += d > 0.75 - rank * 0.04 ? set[Math.floor(R() * set.length)] : d > 0.38 ? '·' : ' ';
    }
    out += `<text x="2" y="${8 + y * 8.4}">${esc(line)}</text>`;
  }
  const g = esc(card.glyph || card.name.slice(0, 3)), glen = [...(card.glyph || 'xxx')].length;
  const gs = Math.min(44, 150 / Math.max(2.2, glen));
  return `<svg class="art-svg gen" viewBox="0 0 184 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="${id}r" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="hsl(${hue} 90% 60% / .55)"/><stop offset="1" stop-color="hsl(${hue} 80% 30% / 0)"/></radialGradient></defs>
    <rect width="184" height="148" fill="url(#${id}r)"/>
    <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="7.6" fill="hsl(${hue} 85% 72% / .55)" xml:space="preserve">${out}</g>
    <text x="92" y="${76 + gs * 0.34}" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-weight="800" font-size="${gs.toFixed(1)}"
      fill="hsl(${hue} 100% 92%)" stroke="hsl(${hue} 70% 18%)" stroke-width="${(gs / 14).toFixed(1)}" paint-order="stroke" class="glyph">${g}</text></svg>`;
}

// full card face. opts: { serial, count, small, isNew }
export function cardHTML(id, opts = {}) {
  const card = CARD[id]; if (!card) return '';
  const col = COLLECTION[card.col], rar = RARITY[card.r];
  return `<div class="card r-${card.r}" data-card="${esc(id)}" style="--hue:${col.hue}" tabindex="0" role="button" aria-label="${esc(card.name)}, ${esc(rar.name)}">
    <div class="card-face">
      <div class="c-head"><span class="c-name">${esc(card.name)}</span><span class="c-col" title="${esc(col.name)}">${esc(col.icon)}</span></div>
      <div class="c-art">${artSVG(card)}</div>
      <div class="c-type"><span>${esc(col.name)}</span><span>${esc(card.cat || '')}</span></div>
      <p class="c-text">${esc(card.desc)}</p>
      <div class="c-foot"><span class="c-gem" aria-hidden="true"></span><span class="c-rar">${esc(rar.name)}</span><span class="c-no">${opts.serial ? '#' + opts.serial : cardNo(id)}</span></div>
    </div>
    <div class="c-foil" aria-hidden="true"></div><div class="c-glare" aria-hidden="true"></div>
    ${opts.count > 1 ? `<span class="c-count">×${opts.count}</span>` : ''}
    ${opts.isNew ? '<span class="c-new">Nouvelle</span>' : ''}
  </div>`;
}

// a missing card: you see its frame (so its rarity) and its number, not what it is
export function ghostHTML(id) {
  const card = CARD[id], col = COLLECTION[card.col];
  return `<div class="card ghost r-${card.r}" data-ghost="${esc(id)}" style="--hue:${col.hue}" aria-label="Carte manquante ${cardNo(id)}">
    <div class="card-face"><div class="ghost-in"><span class="ghost-q">?</span><span class="ghost-no">${cardNo(id)}</span><span class="ghost-r">${esc(RARITY[card.r].name)}</span></div></div></div>`;
}

export function backHTML(r = '') {
  return `<div class="card back ${r ? 'r-' + r : ''}"><div class="card-face"><div class="back-in"><span class="back-logo">am</span><span class="back-sub">asciimaster</span></div></div></div>`;
}

// holographic tilt: the light follows the pointer
export function bindTilt(root) {
  root.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.card:not(.ghost):not(.back), .pack'); if (!el || !el.closest('.tilt-zone')) return;
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    el.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg'); el.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
    el.classList.add('lit');
  });
  root.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.('.card, .pack'); if (!el || el.contains(e.relatedTarget)) return;
    el.classList.remove('lit'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry');
  });
}
