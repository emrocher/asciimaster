// App shell: state, navigation, top bar, landing page, toasts and dialogs.
import { api, hasToken, setToken } from './api.js';
import { cardHTML, esc, bindTilt } from './card.js';
import { levelOf, xpFor } from '../shared/rules.js';
import { VIEWS } from './views.js';

export const S = { me: null, config: null, copies: [], byCard: new Map(), feed: null };
const $ = (s, el = document) => el.querySelector(s);
export { $ };

// ---------------------------------------------------------------- state helpers
export function setCopies(list) {
  S.copies = list.map(([id, card, serial, state]) => ({ id, card, serial, state }));
  indexCopies();
}
function indexCopies() {
  S.byCard = new Map();
  for (const c of S.copies) { if (!S.byCard.has(c.card)) S.byCard.set(c.card, []); S.byCard.get(c.card).push(c); }
}
export function addCopies(cards) { for (const c of cards) S.copies.push({ id: c.id, card: c.card, serial: c.serial, state: 'album' }); indexCopies(); }
export function removeCopies(ids) { const s = new Set(ids); S.copies = S.copies.filter((c) => !s.has(c.id)); indexCopies(); }
export const sellPrice = (r) => S.config?.rarities.find((x) => x.code === r)?.sell ?? 0;
export function setMe(me) {
  const before = S.me?.octets;
  S.me = me; renderTop();
  if (me.gifted) giftToast();
  if (before != null && before !== me.octets) { const o = $('#oct'); o?.classList.remove('bump'); void o?.offsetWidth; o?.classList.add('bump'); }
}
const giftToast = () => toast('Ton booster du jour est arrivé dans ta réserve !');
export const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
export const coin = (sm) => `<span class="coin ${sm ? 'sm' : ''}">o</span>`;
export const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'à l’instant'; if (s < 3600) return `il y a ${Math.floor(s / 60)} min`; if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

// ---------------------------------------------------------------- toasts and dialogs
let toastT = 0;
export function toast(msg, bad = false) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = 'toast'), 3200);
}
export function modal(html, onClose) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html; document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', key); onClose?.(); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  bindTilt(m);
  return { el: m, close };
}
export function confirmBox(title, text, okLabel, cls = 'primary') {
  return new Promise((res) => {
    const m = modal(`<div class="confirm"><h3>${title}</h3><p class="sub">${text}</p>
      <div class="row"><button class="btn ghost" data-close>Annuler</button><button class="btn ${cls}" data-ok>${okLabel}</button></div></div>`, () => res(false));
    m.el.querySelector('[data-ok]').onclick = () => { res(true); m.el.remove(); };
  });
}

// ---------------------------------------------------------------- navigation
const ICONS = {
  accueil: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  collection: '<rect x="3" y="3" width="7.5" height="10" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="10" rx="1.5"/><path d="M3 17h18M3 21h18"/>',
  boutique: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  marche: '<path d="m14 5 5 5M4 20l7-7M11.5 7.5l5 5M9 10l5-5 5 5-5 5z"/>',
  defis: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
};
const NAV = [['accueil', 'Accueil'], ['collection', 'Collection'], ['boutique', 'Boutique'], ['marche', 'Marché'], ['defis', 'Défis'], ['profil', 'Profil']];
export const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

function renderTop() {
  const me = S.me; if (!me) return;
  const lv = levelOf(me.xp), p = Math.round(((me.xp - xpFor(lv)) / (xpFor(lv + 1) - xpFor(lv))) * 100);
  $('#oct-n').textContent = fmt(me.octets);
  $('#lvl').innerHTML = `<i style="--p:${p}%"><span>${lv}</span></i><b>Niveau ${lv}</b>`;
  const dot = $('#nav [data-v="defis"] .dot'); if (dot) dot.classList.toggle('hidden', !me.daily.ready);
  const so = me.social || {}, pd = $('#nav [data-v="profil"] .dot'); if (pd) pd.classList.toggle('hidden', !(so.requests + so.trades + so.gifts));
}

function shell() {
  document.body.innerHTML = `
  <header class="top"><div class="top-in">
    <a class="logo" href="#/accueil"><span class="logo-mark">am</span><span class="word">ascii<b>master</b></span></a>
    <nav class="nav" id="nav">${NAV.map(([v, l]) => `<a href="#/${v}" data-v="${v}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[v]}</svg><span>${l}</span>${v === 'defis' || v === 'profil' ? '<i class="dot hidden"></i>' : ''}</a>`).join('')}</nav>
    <div class="top-right"><span class="lvl" id="lvl"></span><a class="octets" id="oct" href="#/profil" title="Tes Octets">${coin()}<span id="oct-n">0</span></a></div>
  </div></header>
  <main id="view"></main><div class="toast" id="toast"></div>`;
  bindTilt(document.body);
  renderTop();
}

let current = null;
// friend requests, trades and gifts arrive while you play: refresh the badges now and then
let lastMe = Date.now();
async function pollMe(force) {
  if (!S.me || (!force && Date.now() - lastMe < 20e3)) return;
  lastMe = Date.now();
  try { const { me } = await api('me'); const had = S.me.social || {}; setMe(me);
    const so = me.social || {};
    if (so.requests > (had.requests || 0)) toast('Nouvelle demande d’ami·e !');
    else if (so.trades > (had.trades || 0)) toast('On te propose un échange !');
    else if (so.gifts > (had.gifts || 0)) toast('Tu as reçu un cadeau ! Va voir dans Échanges.');
  } catch {}
}
setInterval(() => { if (document.visibilityState === 'visible') pollMe(); }, 45e3);

export async function route() {
  if (!S.me) return;
  const [, v = 'accueil', ...rest] = (location.hash || '#/accueil').split('/');
  const view = VIEWS[v] ? v : 'accueil';
  const navV = { amis: 'profil', joueur: 'profil', echanges: 'profil', admin: 'profil' }[view] || view;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === navV));
  const el = $('#view');
  if (current !== view) { window.scrollTo(0, 0); current = view; }
  pollMe();
  try { await VIEWS[view](el, rest.map(decodeURIComponent)); }
  catch (e) { el.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}

// ---------------------------------------------------------------- landing
function landing(msg) {
  document.body.innerHTML = `
  <div class="land">
    <div>
      <a class="logo" href="#"><span class="logo-mark">am</span><span>ascii<b>master</b></span></a>
      <h1>Collectionne<br><em>le code.</em></h1>
      <p class="pitch">Ouvre des boosters, découvre les fonctions C, les commandes Unix et les projets de 42 en cartes. Complète tes collections, chasse les légendaires et les mythiques.</p>
      <div class="fan tilt-zone">${cardHTML('strlen')}${cardHTML('malloc')}${cardHTML('fork')}</div>
    </div>
    <div class="auth panel">
      <h2>Commence ta collection</h2>
      <p class="sub">Ton premier booster est offert : 10 Octets à l’arrivée.</p>
      <div class="tabs2"><button data-m="signup" class="on">Créer un compte</button><button data-m="login">J’ai un compte</button></div>
      <form id="auth-f">
        <label class="field"><span>Pseudo</span><input name="name" autocomplete="username" required minlength="3" maxlength="16" placeholder="ton pseudo"></label>
        <label class="field"><span>Mot de passe</span><input name="pass" type="password" autocomplete="new-password" required minlength="6" placeholder="6 caractères minimum"></label>
        <p class="err" id="auth-err">${esc(msg || '')}</p>
        <button class="btn primary big" style="width:100%" id="auth-go">Créer mon compte</button>
      </form>
      <div class="or">ou</div><button class="btn b42" id="b42">Continuer avec 42</button>
    </div>
  </div><div class="toast" id="toast"></div>`;
  bindTilt(document.body);
  let mode = 'signup';
  document.querySelectorAll('.tabs2 button').forEach((b) => (b.onclick = () => {
    mode = b.dataset.m; document.querySelectorAll('.tabs2 button').forEach((x) => x.classList.toggle('on', x === b));
    $('#auth-go').textContent = mode === 'signup' ? 'Créer mon compte' : 'Me connecter';
    $('[name=pass]').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  }));
  $('#auth-f').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('#auth-go');
    btn.disabled = true; $('#auth-err').textContent = '';
    try { const r = await api(mode, { name: f.get('name'), pass: f.get('pass') }); setToken(r.token); await boot(); }
    catch (err) { $('#auth-err').textContent = err.message; btn.disabled = false; }
  };
  $('#b42').onclick = () => start42('login');
}

// ---------------------------------------------------------------- start
export async function boot(msg) {
  // coming back from the 42 sign-in: #t42=<token> or #e42=<error>
  const frag = new URLSearchParams(location.hash.slice(1));
  if (frag.get('t42')) { setToken(frag.get('t42')); history.replaceState(null, '', '#/accueil'); }
  if (frag.get('e42')) { msg = frag.get('e42'); history.replaceState(null, '', location.pathname); }
  if (frag.get('l42')) { history.replaceState(null, '', '#/profil'); setTimeout(() => toast(`Compte 42 lié : ${frag.get('l42')}`), 600); }
  if (!hasToken()) return landing(msg);
  try {
    const [me, config, col] = await Promise.all([api('me'), api('config'), api('collection')]);
    S.config = config; setCopies(col.copies); S.me = me.me;
  } catch (e) {
    if (!hasToken()) return landing(e.status === 401 ? 'Ta session a expiré, reconnecte-toi.' : '');
    document.body.innerHTML = `<div class="empty" style="padding-top:30vh">${esc(e.message)}<br><br><button class="btn" onclick="location.reload()">Réessayer</button></div>`;
    return;
  }
  shell();
  if (S.me.gifted) setTimeout(giftToast, 700);
  if (!location.hash.startsWith('#/')) history.replaceState(null, '', '#/accueil');
  route();
}
// 42 sign-in (login) or linking 42 to the current account (link). Only works on the online site, where the 42 secret is set.
export async function start42(mode) {
  try { location.href = (await api('42/start', { mode })).url; }
  catch (e) { toast(/pas encore activée/.test(e.message) ? 'La connexion 42 marche sur le site en ligne (pas en local).' : e.message, true); }
}
export async function logout() { try { await api('logout', {}); } catch {} setToken(null); S.me = null; location.hash = ''; landing(); }

window.addEventListener('hashchange', route);
boot();
