// Opening a booster: tear the pack, then reveal the cards one by one, the rarest last.
import { S, toast, setMe, addCopies, coin, go } from './main.js';
import { api } from './api.js';
import { cardHTML, backHTML, esc } from './card.js';
import { COLLECTION } from '../shared/catalog.js';
import { RARITY } from '../shared/rules.js';
import { sfx } from './sfx.js';
import { adBanner, bindAdBanner } from './ads.js';

// SVG filters shared by every pack: crinkled foil reflections and the little bumps of a puffy bag.
// Attached to <html> so it survives the pages rewriting <body>.
function ensureFilters() {
  if (document.getElementById('pk-filters')) return;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="pk-filters" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="pk-crinkle" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.009" numOctaves="3" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="pk-warp" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.009" numOctaves="1" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="pk-bumps" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.009 0.016" numOctaves="4" seed="9" result="n"/>
      <feSpecularLighting in="n" surfaceScale="5" specularConstant="1" specularExponent="16" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>
      <feComposite in="s" in2="SourceAlpha" operator="in"/></filter>
  </defs></svg>`;
  document.documentElement.appendChild(d.firstChild);
}

// each booster has its own wrapper material
export const MATERIAL = { std: ['silver', 'Argenté'], c: ['chrome', 'Chrome'], man: ['gold', 'Doré'], unix: ['clear', 'Transparent'], p42: ['holo', 'Holographique'],
  algo: ['copper', 'Cuivre'], gift: ['holo', 'Surprise'], concept: ['pearl', 'Nacré'], kernel: ['obsidian', 'Obsidienne'] };
export function packHTML(b) {
  ensureFilters();
  const col = b.collection ? COLLECTION[b.collection] : null;
  const hue = col ? col.hue : 255, icon = col ? col.icon : b.id === 'kernel' ? '#!' : 'am';
  const type = b.label || (col ? col.name : b.id === 'kernel' ? 'Édition rare' : 'Toutes collections');
  const mat = (MATERIAL[b.id] || ['silver'])[0];
  const rz = ((b.sort || 0) % 2 ? 2.5 : -3) + ((b.sort || 0) % 3) * 0.6;
  return `<div class="pack m-${mat}" data-pack="${esc(b.id)}" style="--h:${hue};--rz:${rz}deg" role="button" aria-label="Booster ${esc(b.name)}">
    <div class="pk">${mat === 'clear' ? '<div class="pk-inside"><i></i><i></i><i></i></div>' : '<div class="pk-foil"></div>'}<div class="pk-face"><span class="pk-brand">asciimaster</span>
      <div class="pk-mid"><span class="pk-name">${esc(b.name)}</span>${type.toLowerCase() !== b.name.toLowerCase() ? `<span class="pk-type">${esc(type)}</span>` : ''}</div>
      <div class="pk-bot"><b>${b.size} cartes</b></div></div>
      <span class="pk-tear"></span><div class="pk-holo"></div><div class="pk-bumps"></div><div class="pk-shine"></div><div class="pk-seal"></div></div></div>`;
}

const GLOW = { R: '#4ea8ff', E: '#b57bff', L: '#ffc84a', M: '#ff6fb5' };
const RAY = { E: 'rgba(181,123,255,.16)', L: 'rgba(255,200,74,.2)', M: 'rgba(255,140,220,.2)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// opts.res: a request already made (the free booster of the day) instead of buying one
export function openBooster(bo, after, fromEl, opts = {}) {
  const ov = document.createElement('div');
  ov.className = 'opening';
  const glowc = bo.id === 'kernel' ? '#ff5466' : bo.collection ? `hsl(${COLLECTION[bo.collection].hue} 90% 65%)` : '#d4ff3a';
  ov.innerHTML = `<div class="rays"></div><div class="stage" style="--glowc:${glowc}">
      <div class="pk-wrap"><div class="pk-float"><div class="half bot">${packHTML(bo)}</div><div class="half top">${packHTML(bo)}</div><div class="slit"></div><div class="cut"></div></div></div></div>
    <div class="flash"></div><div class="counter"></div><button class="btn sm ghost skip hidden">Tout révéler</button><p class="hint">Glisse le long du haut pour déchirer</p>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const $ = (s) => ov.querySelector(s);
  const close = () => { ov.remove(); document.body.style.overflow = ''; after?.(); };
  const wrap = $('.pk-wrap'), cut = $('.cut');

  // the pack flies from the shop shelf to the middle of the screen
  if (fromEl?.isConnected) {
    const a = fromEl.getBoundingClientRect(), z = wrap.getBoundingClientRect();
    wrap.style.transform = `translate(${a.left + a.width / 2 - (z.left + z.width / 2)}px, ${a.top + a.height / 2 - (z.top + z.height / 2)}px) scale(${a.width / z.width})`;
    void wrap.offsetWidth; wrap.classList.add('fly'); wrap.style.transform = '';
  }
  const chip = document.querySelector('#oct');
  if (chip && !opts.res) { const r = chip.getBoundingClientRect(), sp = document.createElement('div'); sp.className = 'spend'; sp.textContent = `−${bo.price}`; sp.style.left = r.left + 14 + 'px'; sp.style.top = r.bottom + 4 + 'px'; document.body.appendChild(sp); setTimeout(() => sp.remove(), 1200); }
  sfx.coin();

  // the server draws the cards right away; the pack waits to be torn
  const res = (opts.res || api('open', { booster: bo.id })).then((r) => { addCopies(r.cards); setMe(r.me); return r; });
  res.catch((e) => { close(); toast(e.message, true); });

  // tear: drag across the pack (or just tap and it tears by itself)
  let p = 0, startX = null, opened = false, moved = false;
  const setP = (v) => { p = Math.max(p, Math.min(1, v)); cut.style.setProperty('--p', p.toFixed(3)); };
  const stage = $('.stage');
  stage.addEventListener('pointerdown', (e) => { if (opened) return; startX = e.clientX; moved = false; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointermove', (e) => {
    if (opened || startX === null) return;
    const w = wrap.getBoundingClientRect().width, d = (e.clientX - startX) / (w * 0.8);
    if (Math.abs(e.clientX - startX) > 6) moved = true;
    if (moved) { setP(Math.abs(d)); if (p > 0.03 && Math.random() < 0.3) sfx.flip(); if (p >= 0.6) tearOpen(); }
  });
  stage.addEventListener('pointerup', () => {
    if (opened || startX === null) return; startX = null;
    if (!moved || p < 0.6) { // a tap, or not far enough: finish the tear smoothly
      const t0 = performance.now(), from = p;
      const step = (t) => { const k = Math.min(1, (t - t0) / 450); p = 0; setP(from + (1 - from) * k); if (k < 1 && !opened) requestAnimationFrame(step); else tearOpen(); };
      requestAnimationFrame(step);
    }
  });

  async function tearOpen() {
    if (opened) return; opened = true;
    $('.hint').textContent = ''; wrap.classList.add('charged');
    let r; try { [r] = await Promise.all([res, wait(350)]); } catch { return; }
    wrap.classList.remove('charged'); sfx.tear(); wrap.classList.add('opened');
    $('.flash').classList.add('go');
    await wait(420);
    deal(r);
  }

  function deal(r) {
    const cards = r.cards.slice().sort((a, b) => RARITY[a.r].rank - RARITY[b.r].rank);
    const stage = $('.stage');
    stage.querySelectorAll('.flip').forEach((x) => x.remove());
    stage.insertAdjacentHTML('afterbegin', cards.map((c, i) => `<div class="flip rise" style="z-index:${cards.length - i};animation-delay:${i * 40}ms" data-i="${i}">
      <div class="flip-in"><div class="side">${backHTML(RARITY[c.r].rank >= 3 ? c.r : '')}</div><div class="side front">${cardHTML(c.card, { serial: c.serial, isNew: c.new })}</div></div>
      <div class="rar-label" style="color:${GLOW[c.r] || '#c8cde0'}">${RARITY[c.r].name}</div></div>`).join(''));
    setTimeout(() => wrap.classList.add('drop'), 560);
    setTimeout(() => wrap.remove(), 1400);
    $('.skip').classList.remove('hidden');
    $('.skip').onclick = () => summary(r);
    let i = 0, busy = false;
    const counter = () => ($('.counter').textContent = `${Math.min(i + 1, cards.length)} / ${cards.length}`);
    counter(); $('.hint').textContent = 'Touche la carte';
    stage.onclick = async () => {
      if (busy) return;
      const el = stage.querySelector(`.flip[data-i="${i}"]`), c = cards[i];
      if (!el) return;
      busy = true;
      if (!el.classList.contains('shown')) {
        const rank = RARITY[c.r].rank;
        if (rank >= 3) { // build-up before the good ones
          el.style.setProperty('--glow', GLOW[c.r]);
          el.classList.add('charge'); if (rank >= 5) el.classList.add('big');
          if (c.r === 'M') ov.classList.add('dim');
          sfx.charge(rank >= 5);
          await wait(rank >= 6 ? 1500 : rank >= 5 ? 1100 : 600);
          el.classList.remove('charge', 'big');
        }
        sfx.flip(); el.classList.add('shown'); sfx.reveal(c.r);
        if (rank >= 4) { const ry = $('.rays'); ry.style.setProperty('--ray', RAY[c.r]); ry.classList.add('on'); }
        if (rank >= 5) { $('.flash').classList.remove('go'); void ov.offsetWidth; $('.flash').classList.add('go'); }
        if (rank >= 3) burst(GLOW[c.r], rank >= 6 ? 70 : rank >= 5 ? 50 : 24, rank === 6);
        $('.hint').textContent = i === cards.length - 1 ? 'Touche pour voir ton tirage' : 'Touche pour la suivante';
        await wait(rank >= 5 ? 900 : 350);
      } else {
        sfx.tap(); el.classList.add('away'); $('.rays').classList.remove('on'); ov.classList.remove('dim');
        i++;
        if (i >= cards.length) { await wait(300); return summary(r); }
        counter(); $('.hint').textContent = 'Touche la carte';
        await wait(250);
      }
      busy = false;
    };
  }

  function burst(color, n, rainbow) {
    const stage = $('.stage');
    for (let k = 0; k < n; k++) {
      const p = document.createElement('i'); p.className = 'burst';
      const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 260;
      p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
      p.style.background = rainbow ? `hsl(${Math.random() * 360} 100% 70%)` : color;
      p.style.boxShadow = `0 0 10px ${rainbow ? '#fff' : color}`;
      p.style.animationDelay = Math.random() * 120 + 'ms';
      stage.appendChild(p); setTimeout(() => p.remove(), 1400);
    }
  }

  function summary(r) {
    const best = r.cards.reduce((m, c) => Math.max(m, RARITY[c.r].rank), 0), news = r.cards.filter((c) => c.new).length;
    const again = S.me.octets >= bo.price;
    ov.classList.remove('dim');
    ov.innerHTML = `<div class="summary">
      <h2>${best >= 6 ? 'MYTHIQUE !!' : best >= 5 ? 'Une légendaire !' : best >= 4 ? 'Une épique !' : 'Ton tirage'}</h2>
      <p class="sub">${news ? `${news} nouvelle${news > 1 ? 's' : ''} carte${news > 1 ? 's' : ''} dans ton album` : 'Que des doublons cette fois : tu peux les revendre depuis l’album.'} · +${r.xp} XP</p>
      <div class="grid tilt-zone">${r.cards.map((c, i) => `<div style="animation-delay:${i * 80}ms">${cardHTML(c.card, { serial: c.serial, isNew: c.new })}</div>`).join('')}</div>
      <div class="row">
        <button class="btn gold big" data-again ${again ? '' : 'disabled'}>Encore un · ${bo.price} ${coin(1)}</button>
        <button class="btn big" data-album>Voir mon album</button>
        <button class="btn big ghost" data-done>Fermer</button></div>
      ${again ? '' : `<div id="adslot" style="max-width:640px;margin:22px auto 0;text-align:left">${adBanner()}</div>`}</div>`;
    const slot = ov.querySelector('#adslot');
    if (slot) { const refresh = () => { slot.innerHTML = adBanner(); bindAdBanner(slot, refresh); const a = ov.querySelector('[data-again]'); if (a) a.disabled = S.me.octets < bo.price; }; bindAdBanner(slot, refresh); }
    ov.querySelector('[data-done]').onclick = close;
    ov.querySelector('[data-album]').onclick = () => { close(); go('#/collection'); };
    ov.querySelector('[data-again]').onclick = () => { ov.remove(); document.body.style.overflow = ''; openBooster(bo, after); };
  }
}
