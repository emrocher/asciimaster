// Opening a booster: tear the pack, then reveal the cards one by one, the rarest last.
import { S, toast, setMe, addCopies, coin, go } from './main.js';
import { api } from './api.js';
import { cardHTML, backHTML, esc } from './card.js';
import { COLLECTION } from '../shared/catalog.js';
import { RARITY } from '../shared/rules.js';
import { sfx } from './sfx.js';
import { adBanner, bindAdBanner } from './ads.js';

export function packHTML(b) {
  const col = b.collection ? COLLECTION[b.collection] : null;
  const hue = col ? col.hue : 255, icon = col ? col.icon : b.id === 'kernel' ? '#!' : 'am';
  return `<div class="pack ${b.id === 'kernel' || b.id === 'std' ? b.id : ''}" data-pack="${esc(b.id)}" style="--h:${hue}" role="button" aria-label="Booster ${esc(b.name)}">
    <div class="pack-in"><span class="pack-top">booster</span>
      <div class="pack-mid"><span class="pack-ic">${esc(icon)}</span><span class="pack-name">${esc(b.name)}</span></div>
      <span class="pack-bot">${b.size} cartes</span></div></div>`;
}

const GLOW = { R: '#4ea8ff', E: '#b57bff', L: '#ffc84a', M: '#ff6fb5' };
const RAY = { E: 'rgba(181,123,255,.16)', L: 'rgba(255,200,74,.2)', M: 'rgba(255,140,220,.2)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function openBooster(bo, after) {
  const ov = document.createElement('div');
  ov.className = 'opening';
  ov.innerHTML = `<div class="rays"></div><div class="stage">${packHTML(bo)}</div><div class="flash"></div>
    <div class="counter"></div><button class="btn sm ghost skip hidden">Tout révéler</button><p class="hint">Touche le booster pour l’ouvrir</p>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const $ = (s) => ov.querySelector(s);
  const close = () => { ov.remove(); document.body.style.overflow = ''; after?.(); };

  // the server draws the cards right away; the pack waits for a tap
  const res = api('open', { booster: bo.id }).then((r) => { addCopies(r.cards); setMe(r.me); return r; });
  res.catch((e) => { close(); toast(e.message, true); });

  let opened = false;
  $('.pack').onclick = async () => {
    if (opened) return; opened = true;
    const pack = $('.pack'); pack.classList.add('shake'); $('.hint').textContent = '';
    sfx.tap();
    let r; try { [r] = await Promise.all([res, wait(700)]); } catch { return; }
    sfx.tear(); pack.classList.remove('shake'); pack.classList.add('torn');
    $('.flash').classList.add('go');
    await wait(380);
    deal(r);
  };

  function deal(r) {
    const cards = r.cards.slice().sort((a, b) => RARITY[a.r].rank - RARITY[b.r].rank);
    const stage = $('.stage');
    stage.innerHTML = cards.map((c, i) => `<div class="flip deal" style="z-index:${cards.length - i};animation-delay:${i * 70}ms" data-i="${i}">
      <div class="flip-in"><div class="side">${backHTML(RARITY[c.r].rank >= 3 ? c.r : '')}</div><div class="side front">${cardHTML(c.card, { serial: c.serial, isNew: c.new })}</div></div>
      <div class="rar-label" style="color:${GLOW[c.r] || '#c8cde0'}">${RARITY[c.r].name}</div></div>`).join('');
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
