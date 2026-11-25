// Friends, player profiles with their showcase, card trades and gifts.
// The server checks everything (friendship, ownership, cards still in the album at the moment of the swap).
import { S, $, toast, modal, confirmBox, setMe, setCopies, removeCopies, fmt, ago } from './main.js';
import { api } from './api.js';
import { cardHTML, esc } from './card.js';
import { CARD, CARDS, COLLECTIONS } from '../shared/catalog.js';
import { RARITY } from '../shared/rules.js';
import { sfx } from './sfx.js';

const rank = (id) => RARITY[CARD[id]?.r]?.rank || 0;
const avatar = (name, cls = '') => `<div class="avatar ${cls}">${esc(String(name).slice(0, 2).toUpperCase())}</div>`;
const online = (d) => d && Date.now() - new Date(d) < 10 * 60e3;
const tabs = (on) => {
  const so = S.me.social || {};
  const badge = (n) => (n ? `<span class="badge">${n}</span>` : '');
  return `<div class="row soc-tabs"><a class="chip ${on === 'profil' ? 'on' : ''}" href="#/profil">Mon profil</a>
    <a class="chip ${on === 'amis' ? 'on' : ''}" href="#/amis">Ami·es ${badge(so.requests)}</a>
    <a class="chip ${on === 'echanges' ? 'on' : ''}" href="#/echanges">Échanges ${badge(so.trades + so.gifts)}</a>
    ${S.me.admin ? `<a class="chip ${on === 'admin' ? 'on' : ''}" href="#/admin">Admin</a>` : ''}</div>`;
};
export { tabs as socialTabs };
const refreshMe = async () => { try { setMe((await api('me')).me); } catch {} };

// ---------------------------------------------------------------- showcase (shared by my profile and other profiles)
export function showcaseHTML(list, mine) {
  const slots = Array.from({ length: 6 }, (_, i) => list[i]);
  return `<div class="vitrine tilt-zone">${slots.map((c) => (c ? cardHTML(c[1], { serial: c[2] }) : `<div class="vslot">${mine ? '+' : ''}</div>`)).join('')}</div>`;
}
export async function editShowcase(after) {
  const cur = S.me.showcase.filter((id) => S.copies.some((c) => c.id === id));
  const ids = await pickCards({ title: 'Ta vitrine', sub: 'Choisis jusqu’à 6 cartes à montrer sur ton profil.', copies: S.copies.filter((c) => c.state === 'album' || c.state === 'auction').map((c) => [c.id, c.card, c.serial]), max: 6, selected: cur, ok: 'Enregistrer' });
  if (!ids) return;
  try { const r = await api('showcase', { ids }); S.me.showcase = r.showcase; toast('Vitrine enregistrée.'); after?.(); } catch (e) { toast(e.message, true); }
}

// ---------------------------------------------------------------- card picker
// copies: [[copyId, cardId, serial]]. Resolves with the chosen copy ids, or null if closed.
export function pickCards({ title, sub = '', copies, max = 12, selected = [], ok = 'Valider', allowNone = false }) {
  return new Promise((res) => {
    const sel = new Set(selected); let done = false, term = '', onlyDup = false;
    const count = {}; for (const c of copies) count[c[1]] = (count[c[1]] || 0) + 1;
    const sorted = [...copies].sort((a, b) => rank(b[1]) - rank(a[1]) || CARD[a[1]].name.localeCompare(CARD[b[1]].name) || a[2] - b[2]);
    const m = modal(`<div class="picker"><div class="pk-h"><div><h3>${esc(title)}</h3><p class="sub">${esc(sub)}</p></div><button class="btn sm ghost" data-close>✕</button></div>
      <div class="row pk-tools"><input class="input" placeholder="Chercher une carte…" data-q><label class="chk"><input type="checkbox" data-dup> Doublons seulement</label></div>
      <div class="pick-grid tilt-zone"></div>
      <div class="pk-foot"><span class="sub" data-n></span><button class="btn gold" data-ok>${esc(ok)}</button></div></div>`, () => { if (!done) res(null); });
    const grid = m.el.querySelector('.pick-grid'), n = m.el.querySelector('[data-n]'), okb = m.el.querySelector('[data-ok]');
    const draw = () => {
      const t = term.toLowerCase();
      const list = sorted.filter((c) => (!t || CARD[c[1]].name.toLowerCase().includes(t)) && (!onlyDup || count[c[1]] > 1));
      grid.innerHTML = list.length ? list.map((c) => `<div class="pick ${sel.has(c[0]) ? 'on' : ''}" data-id="${c[0]}">${cardHTML(c[1], { serial: c[2] })}${count[c[1]] > 1 ? `<span class="dupn">×${count[c[1]]}</span>` : ''}</div>`).join('') : '<p class="sub">Aucune carte.</p>';
      foot();
    };
    const foot = () => { n.textContent = `${sel.size} / ${max} choisie${sel.size > 1 ? 's' : ''}`; okb.disabled = !allowNone && sel.size === 0; };
    grid.onclick = (e) => {
      const p = e.target.closest('.pick'); if (!p) return;
      const id = +p.dataset.id;
      if (sel.has(id)) sel.delete(id); else { if (sel.size >= max) return toast(`${max} cartes maximum.`, true); sel.add(id); }
      p.classList.toggle('on', sel.has(id)); sfx.tap(); foot();
    };
    m.el.querySelector('[data-q]').oninput = (e) => { term = e.target.value; draw(); };
    m.el.querySelector('[data-dup]').onchange = (e) => { onlyDup = e.target.checked; draw(); };
    okb.onclick = () => { done = true; m.close(); res([...sel]); };
    draw();
  });
}
const myAlbum = () => S.copies.filter((c) => c.state === 'album').map((c) => [c.id, c.card, c.serial]);

// ---------------------------------------------------------------- trade composer and gift
async function proposeTrade(p) {
  let theirs;
  try { theirs = (await api(`player/${p.id}/cards`)).copies; } catch (e) { return toast(e.message, true); }
  const give = [], want = [];
  const m = modal(`<div class="picker trade"><div class="pk-h"><div><h3>Échange avec ${esc(p.name)}</h3><p class="sub">Choisis ce que tu donnes et ce que tu demandes. ${esc(p.name)} pourra accepter ou refuser.</p></div><button class="btn sm ghost" data-close>✕</button></div>
    <div class="tr-cols"><div class="tr-side"><div class="tr-h"><b>Tu donnes</b><button class="btn sm" data-g>Choisir</button></div><div class="tr-cards" data-gv></div></div>
      <div class="tr-arrow">⇄</div>
      <div class="tr-side"><div class="tr-h"><b>Tu demandes</b><button class="btn sm" data-w>Choisir</button></div><div class="tr-cards" data-wv></div></div></div>
    <input class="input" maxlength="140" placeholder="Un petit mot (facultatif)" data-note>
    <div class="pk-foot"><span class="sub">Les cartes ne bougent qu’au moment où ${esc(p.name)} accepte.</span><button class="btn gold" data-send disabled>Proposer l’échange</button></div></div>`);
  const mine = myAlbum(), byId = new Map([...mine, ...theirs].map((c) => [c[0], c]));
  const draw = () => {
    for (const [k, arr] of [['gv', give], ['wv', want]]) m.el.querySelector(`[data-${k}]`).innerHTML = arr.length ? arr.map((id) => cardHTML(byId.get(id)[1], { serial: byId.get(id)[2] })).join('') : '<p class="sub">Rien</p>';
    m.el.querySelector('[data-send]').disabled = !give.length && !want.length;
  };
  m.el.querySelector('[data-g]').onclick = async () => { const r = await pickCards({ title: 'Tu donnes', copies: mine, selected: give, allowNone: true }); if (r) { give.splice(0, 99, ...r); draw(); } };
  m.el.querySelector('[data-w]').onclick = async () => { const r = await pickCards({ title: `Cartes de ${p.name}`, copies: theirs, selected: want, allowNone: true }); if (r) { want.splice(0, 99, ...r); draw(); } };
  m.el.querySelector('[data-send]').onclick = async (e) => {
    e.target.disabled = true;
    try { await api('trade/propose', { to: p.id, give, want, note: m.el.querySelector('[data-note]').value }); sfx.coin(); toast(`Proposition envoyée à ${p.name}.`); m.close(); }
    catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  draw();
}
async function giveCards(p) {
  const ids = await pickCards({ title: `Offrir à ${p.name}`, sub: 'Les cartes partent tout de suite dans son album.', copies: myAlbum(), ok: 'Offrir' });
  if (!ids?.length) return;
  if (!(await confirmBox('Offrir ces cartes ?', `${ids.length} carte${ids.length > 1 ? 's' : ''} pour ${esc(p.name)}. C’est définitif.`, 'Offrir', 'gold'))) return;
  try { const r = await api('gift', { to: p.id, ids }); removeCopies(r.given); setMe(r.me); sfx.coin(); toast(`Cadeau envoyé à ${p.name} !`); } catch (e) { toast(e.message, true); }
}

// ---------------------------------------------------------------- friends page
export async function friends(el) {
  el.innerHTML = `${tabs('amis')}
    <section class="panel"><h3>Ajouter un·e ami·e</h3><p class="sub">Tape son pseudo (ou son login 42).</p>
      <div class="row" style="margin-top:12px"><input class="input" placeholder="pseudo" data-find autocomplete="off" style="flex:1;min-width:180px"><button class="btn primary" data-addf>Ajouter</button></div>
      <ul class="sugg" data-sugg></ul></section>
    <div id="fl"><p class="sub" style="margin-top:20px">Chargement…</p></div>`;
  const inp = el.querySelector('[data-find]'), sug = el.querySelector('[data-sugg]');
  const add = async (id) => {
    if (!id) return;
    try { const r = await api('friend/add', { id }); toast(r.status === 'friends' ? 'Vous êtes maintenant ami·es !' : 'Demande envoyée.'); inp.value = ''; sug.innerHTML = ''; await refreshMe(); friends(el); }
    catch (e) { toast(e.message, true); }
  };
  let tmo;
  inp.oninput = () => { clearTimeout(tmo); tmo = setTimeout(async () => {
    const v = inp.value.trim(); if (v.length < 2) { sug.innerHTML = ''; return; }
    try { const { players } = await api('players?q=' + encodeURIComponent(v)); sug.innerHTML = players.map((p) => `<li data-id="${esc(p.id)}">${avatar(p.name, 'sm')}<b>${esc(p.name)}</b>${p.login42 ? `<small>42 · ${esc(p.login42)}</small>` : ''}</li>`).join(''); } catch {}
  }, 220); };
  inp.onkeydown = (e) => { if (e.key === 'Enter') add(inp.value.trim()); };
  sug.onclick = (e) => { const li = e.target.closest('li'); if (li) add(li.dataset.id); };
  el.querySelector('[data-addf]').onclick = () => add(inp.value.trim());

  const { friends: F, incoming, outgoing } = await api('friends');
  const row = (p, actions) => `<li class="friend" data-p="${esc(p.id)}">${avatar(p.name)}<div class="f-txt"><b>${esc(p.name)}${online(p.seen) ? ' <i class="on-dot" title="En ligne"></i>' : ''}</b>
    <small>Niveau ${p.level} · ${p.cards}/${CARDS.length} cartes${p.login42 ? ' · 42' : ''}</small></div><div class="row">${actions}</div></li>`;
  $('#fl').innerHTML = `
    ${incoming.length ? `<div class="section-h"><h2>Demandes reçues</h2></div><ul class="friends panel">${incoming.map((p) => row(p, `<button class="btn sm primary" data-acc="${esc(p.id)}">Accepter</button><button class="btn sm ghost" data-rm="${esc(p.id)}">Refuser</button>`)).join('')}</ul>` : ''}
    <div class="section-h"><h2>Tes ami·es <span class="sub">(${F.length})</span></h2></div>
    ${F.length ? `<ul class="friends panel">${F.map((p) => row(p, `<a class="btn sm" href="#/joueur/${esc(p.id)}">Profil</a>`)).join('')}</ul>` : '<div class="panel empty">Pas encore d’ami·e. Ajoute tes potes avec leur pseudo !</div>'}
    ${outgoing.length ? `<div class="section-h"><h2>En attente</h2></div><ul class="friends panel">${outgoing.map((p) => row(p, `<button class="btn sm ghost" data-rm="${esc(p.id)}">Annuler</button>`)).join('')}</ul>` : ''}`;
  el.querySelectorAll('[data-acc]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); add(b.dataset.acc); }));
  el.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async (e) => { e.stopPropagation(); await api('friend/remove', { id: b.dataset.rm }); await refreshMe(); friends(el); }));
  el.querySelectorAll('.friend').forEach((li) => (li.onclick = (e) => { if (!e.target.closest('button,a')) location.hash = '#/joueur/' + li.dataset.p; }));
}

// ---------------------------------------------------------------- someone's profile
export async function player(el, [id]) {
  if (!id || id === S.me.id) { location.hash = '#/profil'; return; }
  el.innerHTML = '<p class="sub">Chargement…</p>';
  const { player: p } = await api('player/' + encodeURIComponent(id));
  const own = new Set(p.cards), mine = new Set(S.copies.map((c) => c.card));
  const theyHaveIMiss = p.cards.filter((c) => !mine.has(c)).length;
  const rel = { friends: '<button class="btn sm gold" data-trade>Proposer un échange</button><button class="btn sm" data-give>Offrir des cartes</button><button class="btn sm ghost" data-unf>Retirer des ami·es</button>',
    none: '<button class="btn sm primary" data-addf>Ajouter en ami·e</button>', sent: '<span class="chip">Demande envoyée</span>',
    incoming: '<button class="btn sm primary" data-addf>Accepter sa demande</button>' }[p.relation] || '';
  el.innerHTML = `
    <a class="back" href="#/amis">← Ami·es</a>
    <section class="panel"><div class="prof-head">${avatar(p.name)}
      <div style="flex:1;min-width:200px"><h1 style="font-size:28px">${esc(p.name)}${online(p.seen) ? ' <i class="on-dot" title="En ligne"></i>' : ''}</h1>
        <p class="sub">Niveau ${p.level}${p.login42 ? ` · 42 : ${esc(p.login42)}` : ''} · depuis le ${new Date(p.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="row">${rel}</div></div>
      <div class="stats">
        <div class="stat"><b>${p.cards.length}/${CARDS.length}</b><small>cartes différentes · ${Math.round(p.cards.length / CARDS.length * 100)} %</small></div>
        <div class="stat"><b>${fmt(p.copies)}</b><small>cartes en tout</small></div>
        <div class="stat"><b>${fmt(p.boosters)}</b><small>boosters ouverts</small></div>
        <div class="stat"><b>${theyHaveIMiss}</b><small>cartes qui te manquent</small></div>
      </div></section>
    <div class="section-h"><h2>Vitrine</h2></div>
    ${p.showcase.length ? showcaseHTML(p.showcase) : `<div class="panel empty">${esc(p.name)} n’a encore rien mis en vitrine.</div>`}
    <div class="section-h"><h2>Collections</h2></div>
    <div class="col-bars panel">${COLLECTIONS.map((c) => { const n = c.cards.filter((k) => own.has(k.id)).length; return `<div class="cb"><span>${esc(c.name)}</span><div class="bar"><i style="width:${n / c.cards.length * 100}%;background:hsl(${c.hue} 70% 60%)"></i></div><b>${n}/${c.cards.length}</b></div>`; }).join('')}</div>`;
  const on = (sel, fn) => { const b = el.querySelector(sel); if (b) b.onclick = fn; };
  on('[data-addf]', async () => { try { const r = await api('friend/add', { id: p.id }); toast(r.status === 'friends' ? 'Vous êtes maintenant ami·es !' : 'Demande envoyée.'); await refreshMe(); player(el, [id]); } catch (e) { toast(e.message, true); } });
  on('[data-unf]', async () => { if (await confirmBox('Retirer des ami·es ?', `Tu ne pourras plus échanger avec ${esc(p.name)}.`, 'Retirer', 'danger')) { await api('friend/remove', { id: p.id }); player(el, [id]); } });
  on('[data-trade]', () => proposeTrade(p));
  on('[data-give]', () => giveCards(p));
}

// ---------------------------------------------------------------- trades page
export async function trades(el) {
  el.innerHTML = `${tabs('echanges')}<div id="tl"><p class="sub" style="margin-top:20px">Chargement…</p></div>`;
  const { trades: T } = await api('trades');
  await refreshMe();
  try { setCopies((await api('collection')).copies); } catch {}
  const mini = (list) => list.length ? list.map((c) => `<span class="tcard"><i class="r-dot rc-${CARD[c.card]?.r}"></i>${esc(CARD[c.card]?.name || c.card)} <small>#${c.serial}</small></span>`).join('') : '<span class="sub">rien</span>';
  const ST = { accepted: ['Accepté', 'ok'], declined: ['Refusé', 'no'], cancelled: ['Annulé', 'no'], failed: ['Impossible : une carte n’était plus disponible', 'no'], pending: ['En attente', ''] };
  const item = (t) => {
    const inc = t.to === S.me.id, other = inc ? t.from_name : t.to_name;
    if (t.kind === 'gift') return `<li class="trade-it ${t.fresh ? 'fresh' : ''}"><div class="t-h"><b>${inc ? `<span class="gift-tag">Cadeau</span> ${esc(other)} t’a offert` : `Tu as offert à ${esc(other)}`}</b><time>${ago(t.at)}</time></div><div class="t-cards">${mini(t.give)}</div>${t.note ? `<p class="t-note">« ${esc(t.note)} »</p>` : ''}</li>`;
    const [lab, cls] = ST[t.status] || [t.status, ''];
    return `<li class="trade-it ${t.status === 'pending' && inc ? 'fresh' : ''}"><div class="t-h"><b>${inc ? `${esc(other)} te propose` : `Ta proposition à ${esc(other)}`}</b><span class="t-st ${cls}">${lab}</span><time>${ago(t.at)}</time></div>
      <div class="t-swap"><div><small>${inc ? `${esc(other)} donne` : 'Tu donnes'}</small><div class="t-cards">${mini(t.give)}</div></div><span class="tr-arrow">⇄</span>
        <div><small>${inc ? 'Tu donnes' : `${esc(other)} donne`}</small><div class="t-cards">${mini(t.want)}</div></div></div>
      ${t.note ? `<p class="t-note">« ${esc(t.note)} »</p>` : ''}
      ${t.status === 'pending' ? `<div class="row">${inc ? `<button class="btn sm gold" data-ans="${t.id}" data-acc="1">Accepter</button><button class="btn sm ghost" data-ans="${t.id}">Refuser</button>` : `<button class="btn sm ghost" data-ans="${t.id}">Annuler</button>`}</div>` : ''}</li>`;
  };
  const pend = T.filter((t) => t.status === 'pending'), past = T.filter((t) => t.status !== 'pending');
  $('#tl').innerHTML = `
    <div class="section-h"><h2>En cours</h2></div>${pend.length ? `<ul class="trades">${pend.map(item).join('')}</ul>` : '<div class="panel empty">Aucun échange en cours. Va sur le profil d’un·e ami·e pour lui en proposer un.</div>'}
    <div class="section-h"><h2>Historique</h2></div>${past.length ? `<ul class="trades">${past.map(item).join('')}</ul>` : '<div class="panel empty">Rien pour l’instant.</div>'}`;
  el.querySelectorAll('[data-ans]').forEach((b) => (b.onclick = async () => {
    const accept = !!b.dataset.acc;
    if (accept && !(await confirmBox('Accepter l’échange ?', 'Les cartes changent de main tout de suite.', 'Accepter', 'gold'))) return;
    b.disabled = true;
    try {
      const r = await api('trade/answer', { id: +b.dataset.ans, accept });
      if (r.copies) setCopies(r.copies);
      setMe(r.me);
      toast({ accepted: 'Échange fait ! Les cartes sont dans ton album.', failed: 'Échange impossible : une des cartes n’est plus disponible.', closed: 'C’est noté.' }[r.status] || 'OK', r.status === 'failed');
      if (r.status === 'accepted') sfx.coin();
      trades(el);
    } catch (e) { toast(e.message, true); b.disabled = false; }
  }));
}

// ---------------------------------------------------------------- admin: every account
export async function admin(el) {
  if (!S.me.admin) { location.hash = '#/profil'; return; }
  el.innerHTML = `${tabs('admin')}<p class="sub">Chargement…</p>`;
  const { users: U, totals } = await api('admin/users');
  const day = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: '2-digit' }) + ' ' + new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const now = Date.now(), active = (h) => U.filter((u) => now - new Date(u.seen_at) < h * 3600e3).length;
  let term = '', sortBy = 'created_at';
  const draw = () => {
    const t = term.toLowerCase();
    const list = U.filter((u) => !t || u.id.includes(t) || (u.login42 || '').includes(t))
      .sort((a, b) => (sortBy === 'created_at' || sortBy === 'seen_at' ? new Date(b[sortBy]) - new Date(a[sortBy]) : b[sortBy] - a[sortBy]));
    el.querySelector('#adm').innerHTML = `<table class="adm-t"><thead><tr><th>Pseudo</th><th>42</th><th data-s="created_at">Inscription</th><th data-s="seen_at">Dernière visite</th>
      <th data-s="xp">Niv.</th><th data-s="octets">Octets</th><th data-s="uniq">Cartes</th><th data-s="boosters">Boosters</th><th data-s="friends">Ami·es</th></tr></thead>
      <tbody>${list.map((u) => `<tr><td><a href="#/joueur/${esc(u.id)}"><b>${esc(u.name)}</b></a>${u.is_admin ? ' <span class="gift-tag">admin</span>' : ''}${online(u.seen_at) ? ' <i class="on-dot"></i>' : ''}</td>
        <td>${u.login42 ? esc(u.login42) : '<span class="sub">—</span>'}</td><td>${day(u.created_at)}</td><td>${ago(u.seen_at)}</td>
        <td>${u.level}</td><td>${fmt(u.octets)}</td><td>${u.uniq}/${CARDS.length} <small class="sub">(${u.copies})</small></td><td>${u.boosters}</td><td>${u.friends}</td></tr>`).join('')}</tbody></table>
      ${list.length ? '' : '<p class="sub" style="padding:12px">Aucun compte.</p>'}`;
    el.querySelectorAll('[data-s]').forEach((th) => { th.classList.toggle('on', th.dataset.s === sortBy); th.onclick = () => { sortBy = th.dataset.s; draw(); }; });
  };
  el.innerHTML = `${tabs('admin')}
    <div class="stats">
      <div class="stat"><b>${U.length}</b><small>comptes</small></div>
      <div class="stat"><b>${U.filter((u) => u.login42).length}</b><small>connectés avec 42</small></div>
      <div class="stat"><b>${active(24)}</b><small>actifs ces 24 h</small></div>
      <div class="stat"><b>${fmt(totals.boosters)}</b><small>boosters ouverts</small></div>
    </div>
    <div class="section-h"><h2>Tous les comptes</h2><input class="input" placeholder="Chercher un pseudo ou un login 42" data-q style="min-width:240px"></div>
    <section class="panel adm-wrap" id="adm"></section>`;
  el.querySelector('[data-q]').oninput = (e) => { term = e.target.value; draw(); };
  draw();
}
