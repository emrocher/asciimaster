'use strict';
// ============ accounts, cloud save, friends and public profiles (talks to /api) ============
const TOK_KEY = 'aquarium.ascii.tok';
const NET = { tok: null, me: null, friends: [], reqIn: [], reqOut: [], gifts: [], results: null, q: '', busy: false };
try { NET.tok = localStorage.getItem(TOK_KEY); } catch {}
// is the real 42 sign-in set up on the server? (then the 42 buttons show, the typed login field hides)
fetch('/api/config').then((r) => r.json()).then((c) => { NET.oauth42 = !!c.oauth42; document.documentElement.classList.toggle('has42', NET.oauth42); }).catch(() => {});
async function start42(mode, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Ouverture de 42…'; }
  try { if (G) { save(); if (mode === 'link') await upload(true); } const r = await api('42/start', 'POST', { mode }); location.href = r.url; }
  catch (e) { if (btn) { btn.disabled = false; btn.innerHTML = '<b class="m42">42</b> Réessayer'; } log?.(e.message); }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-42]'); if (b) start42(b.dataset['42'], b);
  if (ev.target.closest('#unlink42')) confirmBox('Délier ton compte 42 ?', 'Tu pourras toujours te connecter avec ton pseudo et ton mot de passe.', 'Délier', async () => { try { const r = await api('me', 'POST', { login42: '' }); NET.me = r.me; profData = r.me; log('Compte 42 délié'); renderProfile(); } catch (e) { log(e.message); } });
});
const b42 = (u) => u.login42 ? `<a class="b42" href="https://profile.intra.42.fr/users/${encodeURIComponent(u.login42)}" target="_blank" rel="noopener">42 · ${esc(u.login42)}${u.v42 ? ' ✓' : ''}</a>` : '';

async function api(path, method = 'GET', body) {
  const r = await fetch('/api/' + path, { method, headers: { 'content-type': 'application/json', ...(NET.tok ? { authorization: 'Bearer ' + NET.tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = {}; try { d = await r.json(); } catch {}
  if (r.status === 401 && NET.tok && !['login', 'signup'].includes(path)) { setToken(null); if (BOOTED) location.reload(); }
  if (!r.ok) throw new Error(d.error || 'Pas de connexion au serveur');
  return d;
}
function setToken(t) { NET.tok = t; try { t ? localStorage.setItem(TOK_KEY, t) : localStorage.removeItem(TOK_KEY); } catch {} if (!t) { NET.me = null; NET.friends = []; NET.reqIn = []; NET.reqOut = []; NET.gifts = []; } meChip(); }
const logged = () => !!(NET.tok && NET.me);

// ---------------------------------------------------------------- what friends see of you
function rarRank(f) { return RARITY_ORDER.indexOf(SPECIES_BY_ID[f.sp]?.r || 'C'); }
function showcaseFish() {
  const pinned = (G.showcase || []).map((id) => G.fish.find((f) => f.id === id)).filter(Boolean);
  if (pinned.length) return pinned.slice(0, 6);
  return [...G.fish].sort((a, b) => fishValue(b) - fishValue(a)).slice(0, 6);
}
const fishLite = (f) => ({ sp: f.sp, name: f.name, mut: f.mut || null, alt: !!f.alt, jit: f.jit || 0, seed: f.seed, size: f.size, growth: f.growth, r: SPECIES_BY_ID[f.sp]?.r });
function myProfile() {
  const sc = showcaseFish();
  return {
    fish: G.fish.length, species: Object.keys(G.codex).length, total: SPECIES.length, photos: G.wall.length, sold: G.sold,
    tanks: G.tanks.map((T) => ({ type: T.type, skin: T.skin || 'classique', n: fishIn(T).length, cap: T.cap, name: tankName(T), fish: fishIn(T).slice(0, 12).map(fishLite) })),
    showcase: sc.map((f) => ({ ...fishLite(f), id: f.id })), best: sc[0] ? fishLite(sc[0]) : null, room: G.room,
  };
}

// ---------------------------------------------------------------- cloud save
let upT = 0, upBusy = false, upDirty = true;
async function upload(force) {
  if (!NET.tok || !G || upBusy) return;
  upBusy = true;
  try { save(); await api('save', 'PUT', { data: G, profile: myProfile() }); upDirty = false; } catch {} finally { upBusy = false; }
}
setInterval(() => { if (NET.tok && G && !document.hidden) upload(); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) upload(); });

function useServerSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  try { sessionStorage.setItem('aq.synced', '1'); } catch {}
  location.reload();
}
// at start: if the account has a newer game (played on another device), take it
async function syncAtStart() {
  if (!NET.tok) return;
  try {
    const [m, sv] = await Promise.all([api('me'), api('save')]);
    Object.assign(NET, m); meChip(); if (G) { await claimOctets(); await claimSpecies(); }
    let again = false; try { again = sessionStorage.getItem('aq.synced'); sessionStorage.removeItem('aq.synced'); } catch {}
    if (sv.save && migrate(JSON.parse(JSON.stringify(sv.save))) && (!G || (sv.save.last || 0) > (G.last || 0) + 15000) && !again) { useServerSave(sv.save); return; }
    if (!BOOTED) { if (G) enterGame(); else startOnboard(); return; }
    if (G) upload();
    if (view === 'friends') renderFriends();
    if (NET.gifts.length || (NET.trades || []).length) dotTab('friends');
  } catch {}
}

// ---------------------------------------------------------------- header chip
function meChip() {
  const el = $('#me-chip'); if (!el) return;
  el.innerHTML = logged() ? `<span class="av">${esc(NET.me.name[0].toUpperCase())}</span><b>${esc(NET.me.name)}</b>` : `<span class="av">?</span><b>Se connecter</b>`;
  el.classList.toggle('out', !logged());
}
$('#me-chip').onclick = () => (logged() ? openProfile(NET.me.id) : authBox('signup'));

// ---------------------------------------------------------------- sign up / log in
function authForm(su) {
  return `<div class="seg"><button type="button" class="${su ? 'on' : ''}" data-am="signup">Créer un compte</button><button type="button" class="${su ? '' : 'on'}" data-am="login">J’ai déjà un compte</button></div>
    <form class="form auth-f">
      <label>${su ? 'Pseudo' : 'Pseudo ou login 42'}<input type="text" name="name" autocomplete="username" maxlength="20" required placeholder="${su ? 'ex : mimi' : ''}" autocapitalize="off" spellcheck="false"></label>
      <label>Mot de passe<input type="password" name="pass" autocomplete="${su ? 'new-password' : 'current-password'}" minlength="6" required></label>
      ${su ? `<label class="no42">Login 42 <small>(optionnel · si tu es à 42)</small><input type="text" name="login42" maxlength="20" placeholder="ex : jdupont" autocapitalize="off" spellcheck="false"></label>` : ''}
      <p class="err"></p>
      <div class="acts">${'<!--x-->'}<button class="btn pink" id="auth-go">${su ? 'Créer mon compte' : 'Connexion'}</button></div>
    </form>
    <div class="or42 only42"><span>ou</span></div>
    <button type="button" class="btn btn42 only42" data-42="login"><b class="m42">42</b> Continuer avec 42</button>
    <p class="hint42 only42">${su ? 'Ton compte est créé avec ton login 42. Pas de mot de passe à retenir.' : 'Si ton compte est lié à 42.'}</p>`;
}
function bindAuth(root, su, again) {
  root.querySelectorAll('[data-am]').forEach((b) => (b.onclick = () => again(b.dataset.am)));
  const f = root.querySelector('.auth-f');
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), btn = f.querySelector('#auth-go'), err = f.querySelector('.err');
    btn.disabled = true; btn.textContent = '…'; err.textContent = '';
    try {
      const r = await api(su ? 'signup' : 'login', 'POST', fd);
      setToken(r.token); NET.me = r.me; meChip();
      await afterLogin(su);
    } catch (e) { err.textContent = e.message; btn.disabled = false; btn.textContent = su ? 'Créer mon compte' : 'Connexion'; }
  };
}
function authBox(mode = 'signup', why = '') {
  const su = mode === 'signup';
  openModal(`<h3>${su ? 'Créer mon compte' : 'Me connecter'}</h3>
    ${why ? `<p>${esc(why)}</p>` : `<p>${su ? 'Ta partie est sauvegardée en ligne et tu peux ajouter des ami·es.' : 'Retrouve ta partie et tes ami·es.'}</p>`}
    ${authForm(su).replace('<!--x-->', '<button type="button" class="btn" id="m-x">Plus tard</button>')}`);
  $('#m-x').onclick = closeModal;
  bindAuth($('#modal-box'), su, (m) => authBox(m, why));
}
// the landing page: sign up / log in right there, or play without an account
function landingAuth(mode = 'signup') {
  const box = $('#land-auth'); if (!box) return;
  const su = mode === 'signup';
  if (NET.tok) { box.innerHTML = '<h2>Connexion…</h2><p class="sub">On récupère ta partie.</p>'; return; }
  box.innerHTML = `<h2>${su ? 'Crée ton compte' : 'Content·e de te revoir'}</h2>
    <p class="sub">${G ? 'Tu as déjà une partie sur cet appareil : elle sera gardée sur ton compte.' : su ? 'Gratuit. Ensuite tu installes ta chambre et ton premier aquarium.' : 'Connecte-toi pour retrouver tes poissons.'}</p>
    ${authForm(su)}`;
  bindAuth(box, su, landingAuth);
}
window.landingReady = () => {
  landingAuth(NET.tok ? 'login' : 'signup');
  if (pendingInvite) $('#land-invite').innerHTML = `<div class="invite"><span class="av">${esc(pendingInvite[0].toUpperCase())}</span><div><b>${esc(pendingInvite)}</b> t’invite à jouer !<small>Crée ton compte pour l’ajouter en ami·e et voir sa vitrine.</small></div></div>`;
};
function enterGame(first) { document.querySelector('.start')?.remove(); if (!BOOTED) boot(first); }
async function afterLogin(isNew) {
  const sv = isNew ? { save: null } : await api('save');
  const m = await api('me'); Object.assign(NET, m); meChip();
  const srv = sv.save && migrate(JSON.parse(JSON.stringify(sv.save)));
  if (srv && !G) { useServerSave(sv.save); return; }
  if (srv && G) {
    const a = srv.fish.length, b = G.fish.length;
    openModal(`<h3>Quelle partie garder ?</h3><p>Ton compte a déjà une partie. Laquelle tu veux continuer ?</p>
      <div class="choose"><button class="item" id="k-srv"><b>Celle du compte</b><small>${a} poisson${a > 1 ? 's' : ''} · ${fmt(srv.octets)} octets · ${srv.tanks.length} aquarium${srv.tanks.length > 1 ? 's' : ''}</small></button>
      <button class="item" id="k-loc"><b>Celle de cet appareil</b><small>${b} poisson${b > 1 ? 's' : ''} · ${fmt(G.octets)} octets · ${G.tanks.length} aquarium${G.tanks.length > 1 ? 's' : ''}</small></button></div>
      <p class="hint2">L’autre partie sera remplacée.</p>`);
    $('#k-srv').onclick = () => useServerSave(sv.save);
    $('#k-loc').onclick = async () => { closeModal(); await upload(true); enterGame(); welcome(); };
    return;
  }
  closeModal();
  if (!G) { startOnboard(); return; }
  await upload(true);
  enterGame(); welcome(isNew);
}
function welcome(isNew) {
  if (!G) return; // still on the start screen: they pick a tank, then we upload
  log(isNew ? `Compte créé, bienvenue ${NET.me.name} ! Ta partie est sauvegardée en ligne.` : `Re-bonjour ${NET.me.name} !`);
  if (view === 'friends' || view === 'profile') go(view === 'profile' ? 'friends' : view);
  if (pendingInvite) { const p = pendingInvite; pendingInvite = null; openProfile(p); }
}

// ---------------------------------------------------------------- the friends page
function friendCard(c, acts) {
  return `<div class="item fcard" data-prof="${esc(c.id)}">
    <div class="fhead"><span class="av big">${esc(c.name[0].toUpperCase())}</span><div><div class="name">${esc(c.name)}</div>${c.login42 ? `<span class="b42">42 · ${esc(c.login42)}</span>` : ''}</div></div>
    <div class="minis">${(c.top || []).map((f, i) => `<canvas data-mini="${esc(c.id)}:${i}"></canvas>`).join('') || '<span class="meta">Pas encore de poissons</span>'}</div>
    <div class="meta">${c.fish} poisson${c.fish > 1 ? 's' : ''} · ${c.species} espèce${c.species > 1 ? 's' : ''} · vu·e ${ago(c.seen)}</div>
    <div class="row">${acts}</div></div>`;
}
function ago(t) { const m = (now() - t) / 6e4; if (m < 5) return 'à l’instant'; if (m < 60) return `il y a ${Math.round(m)} min`; if (m < 1440) return `il y a ${Math.round(m / 60)} h`; return `il y a ${Math.round(m / 1440)} j`; }
function paintMinis(root, cards) {
  requestAnimationFrame(() => document.querySelectorAll(root + ' [data-mini]').forEach((cv) => {
    const [id, i] = cv.dataset.mini.split(':'), c = cards.find((x) => x.id === id), f = c && c.top[+i];
    if (f && SPECIES_BY_ID[f.sp]) paintFish(cv, f);
  }));
}
function inviteLink() { return location.origin + location.pathname + '?ami=' + encodeURIComponent(NET.me.id); }

function renderFriends() {
  const L = logged(), all = [...NET.friends, ...NET.reqIn, ...NET.reqOut, ...(NET.results || [])];
  const rel = (id) => (NET.friends.some((x) => x.id === id) ? 'friend' : NET.reqIn.some((x) => x.id === id) ? 'in' : NET.reqOut.some((x) => x.id === id) ? 'out' : NET.me && id === NET.me.id ? 'me' : '');
  const relBtn = (c) => ({ friend: '<span class="tag ok">Ami·e ✓</span>', in: `<button class="btn green small" data-acc="${esc(c.id)}">Accepter</button>`, out: '<span class="tag">Demande envoyée</span>', me: '<span class="tag">C’est toi</span>' }[rel(c.id)] || `<button class="btn pink small" data-add="${esc(c.id)}">Ajouter</button>`);
  $('#v-friends').innerHTML = `<div>
    ${L ? `<div class="hello"><div><h2>Mes ami·es</h2><p class="sub">Connecté·e en tant que <b>${esc(NET.me.name)}</b>${NET.me.login42 ? ` · <span class="b42">42 · ${esc(NET.me.login42)}</span>` : ''}</p></div>
      <div class="row"><button class="btn" data-prof="${esc(NET.me.id)}">Mon profil</button><button class="btn gold" id="inv">Inviter un·e ami·e</button></div></div>`
    : `<div class="hero"><h2>Joue avec tes ami·es</h2><p class="sub">Crée un compte pour sauvegarder ta partie en ligne, ajouter des ami·es (par pseudo ou login 42), visiter leurs vitrines et leur envoyer des poissons.</p>
      <div class="row"><button class="btn pink" data-auth="signup">Créer un compte</button><button class="btn" data-auth="login">Se connecter</button></div></div>`}
    ${L ? refBox() : ''}
    <form class="search" id="srch"><input type="text" id="q" placeholder="Chercher par pseudo ou login 42…" value="${esc(NET.q)}" autocapitalize="off" spellcheck="false"><button class="btn green">Chercher</button></form>
    ${NET.results ? `<div class="grid">${NET.results.map((c) => friendCard(c, `<button class="btn small" data-prof="${esc(c.id)}">Voir</button>${relBtn(c)}`)).join('') || '<p class="sub">Personne trouvé·e avec ce nom.</p>'}</div>` : ''}
    ${L && (NET.trades || []).length ? `<h2>Propositions d’échange</h2><div class="trades">${NET.trades.map((t) => { const mineF = G.fish.find((f) => f.id === t.want.id); return `
      <div class="trade"><p><b>${esc(t.fromName)}</b> te propose :</p>
        <div class="swap"><div><canvas data-tg="${t.id}"></canvas><b>${esc(fname(t.give))}</b><small>${esc(SPECIES_BY_ID[t.give.sp]?.name || '?')}</small></div><span class="arrow">⇄</span>
        <div><canvas data-tw="${t.id}"></canvas><b>${esc(fname(t.want))}</b><small>${mineF ? 'ton poisson' : 'tu ne l’as plus'}</small></div></div>
        ${t.msg ? `<p class="meta">« ${esc(t.msg)} »</p>` : ''}
        <div class="row">${mineF ? `<button class="btn green" data-tacc="${t.id}">Accepter</button>` : ''}<button class="btn" data-tdec="${t.id}">Refuser</button></div></div>`; }).join('')}</div>` : ''}
    ${L && NET.gifts.length ? `<h2>Cadeaux reçus</h2><div class="grid">${NET.gifts.map((g) => g.type === 'egg' ? `<div class="item"><canvas class="egg" data-gift="${g.id}"></canvas><div class="name">${esc(g.egg.name)}</div><div class="meta">Parrainage : ${esc(g.msg || 'de la part de ' + g.from)}</div><button class="btn green" data-claim="${g.id}">Récupérer l’œuf</button></div>`
      : `<div class="item"><canvas data-gift="${g.id}"></canvas><div class="name">${esc(fname(g.fish))}</div><div class="meta">${esc(SPECIES_BY_ID[g.fish.sp]?.name || '?')} · de la part de <b>${esc(g.from)}</b></div>${g.msg ? `<div class="meta">« ${esc(g.msg)} »</div>` : ''}<button class="btn green" data-claim="${g.id}">Accueillir</button></div>`).join('')}</div>` : ''}
    ${L && NET.reqIn.length ? `<h2>Demandes reçues</h2><div class="grid">${NET.reqIn.map((c) => friendCard(c, `<button class="btn green small" data-acc="${esc(c.id)}">Accepter</button><button class="btn small" data-dec="${esc(c.id)}">Refuser</button>`)).join('')}</div>` : ''}
    ${L ? `<h2>${NET.friends.length ? `${NET.friends.length} ami·e${NET.friends.length > 1 ? 's' : ''}` : 'Pas encore d’ami·es'}</h2>
      ${NET.friends.length ? `<div class="grid">${NET.friends.map((c) => friendCard(c, `<button class="btn small" data-prof="${esc(c.id)}">Voir sa vitrine</button><button class="btn pink small" data-gift-to="${esc(c.id)}">Envoyer un poisson</button>`)).join('')}</div>` : '<p class="sub">Cherche quelqu’un au-dessus, ou envoie ton lien d’invitation.</p>'}
      ${NET.reqOut.length ? `<p class="sub">En attente : ${NET.reqOut.map((c) => `<a href="#" data-prof="${esc(c.id)}">${esc(c.name)}</a>`).join(', ')}</p>` : ''}` : ''}
    <details class="codes"><summary>Échanger un poisson par code (sans compte)</summary>
      <p class="sub">Choisis un poisson : il quitte ton aquarium et tu obtiens un code à envoyer (message, DM…).</p>
      <div class="grid">${G.fish.map((f) => `<div class="item"><canvas data-paint="${f.id}"></canvas><div class="name">${esc(fname(f))}</div><div class="meta">${esc(spName(f))} · ${stage(f.growth)}</div><button class="btn pink" data-send="${f.id}">Envoyer</button></div>`).join('') || '<p class="sub">Aucun poisson à envoyer</p>'}</div>
      <h3>Recevoir</h3><textarea id="f-code" placeholder="AQUA1.…"></textarea>
      <p><button class="btn green" id="f-get">Accueillir le poisson</button></p></details>
  </div>`;
  paintMinis('#v-friends', all);
  requestAnimationFrame(() => (NET.trades || []).forEach((t) => { const a = document.querySelector(`#v-friends [data-tg="${t.id}"]`), b = document.querySelector(`#v-friends [data-tw="${t.id}"]`); if (a) paintFish(a, t.give); if (b) paintFish(b, G.fish.find((f) => f.id === t.want.id) || t.want); }));
  requestAnimationFrame(() => document.querySelectorAll('#v-friends [data-gift]').forEach((cv) => { const g = NET.gifts.find((x) => x.id === cv.dataset.gift); if (g) g.type === 'egg' ? paintEgg(cv, g.egg) : paintFish(cv, g.fish); }));
  $('#v-friends details').ontoggle = (ev) => { if (ev.target.open) paintAll('#v-friends', (id) => G.fish.find((f) => f.id === id)); };
}
$('#v-friends').addEventListener('submit', async (ev) => {
  if (ev.target.id !== 'srch') return; ev.preventDefault();
  NET.q = $('#q').value.trim();
  if (NET.q.length < 2) { NET.results = null; renderFriends(); return; }
  try { NET.results = (await api('search?q=' + encodeURIComponent(NET.q))).results; } catch (e) { flashMsg(e.message); NET.results = []; }
  renderFriends(); $('#q')?.focus();
});
$('#v-friends').addEventListener('click', (ev) => {
  const t = ev.target.closest('button, a, [data-prof]'); if (!t) return;
  const d = t.dataset;
  if (d.auth) return authBox(d.auth);
  if (t.id === 'inv') return invite();
  if (d.add) { ev.stopPropagation(); return addFriend(d.add); }
  if (d.acc) { ev.stopPropagation(); return friendAct('friends/accept', { from: d.acc }, 'Vous êtes ami·es !'); }
  if (d.dec) { ev.stopPropagation(); return friendAct('friends/decline', { who: d.dec }); }
  if (d.giftTo) { ev.stopPropagation(); return giftPicker(d.giftTo); }
  if (d.claim) return claimGift(d.claim);
  if (d.tacc) return tradeAnswer(d.tacc, true);
  if (d.tdec) return tradeAnswer(d.tdec, false);
  if (t.id === 'ref-copy') return navigator.clipboard?.writeText(inviteLink()).then(() => (t.textContent = 'Lien copié !'));
  if (t.id === 'ref-go') return useRefCode($('#ref-in').value, (m) => { log(m); refreshMe().then(renderFriends); });
  if (d.prof && !d.send) { ev.preventDefault(); return openProfile(d.prof); }
});

function flashMsg(m) { log(m); }
async function refreshMe() { try { Object.assign(NET, await api('me')); await claimOctets(); await claimSpecies(); } catch {} }
// fish not yet in the server registry (from before, or brought with a code): register them; a species that is
// already someone else's is reborn as another free species of the same rarity
async function claimSpecies() {
  if (!G || !logged()) return;
  for (const e of G.eggs) if (e.wait) { e.retry = 0; e.wait = false; } // logged in: waiting eggs can hatch now
  const todo = G.fish.filter((f) => !f.reg); if (!todo.length) return;
  try {
    const { map } = await api('species/claim', 'POST', { list: todo.map((f) => ({ sp: f.sp, fid: f.id })) });
    for (const f of todo) {
      const nsp = map[f.id]; if (!nsp) continue;
      if (nsp !== f.sp && SPECIES_BY_ID[nsp]) { const was = fname(f); f.sp = nsp; f.alt = false; live.delete(f.id); G.codex[nsp] = true; takePhoto(f, true); log(`${was} existait déjà chez quelqu’un : ton poisson renaît en ${fname(f)} !`); }
      f.reg = true;
    }
    save(); hud(); upload(true);
  } catch {}
}
function releaseSpecies(f) { if (logged()) api('species/release', 'POST', { sp: f.sp }).catch(() => {}); }
// octets coming back from auctions (sold, or outbid) are added right away
async function claimOctets() {
  if (!G) return; // no game loaded yet: keep them on the server for later
  for (const g of NET.gifts.filter((x) => x.type === 'octets')) {
    try { const r = await api('gift/claim', 'POST', { id: g.id }); const n = Math.max(0, Math.round(+r.gift.amount || 0)); G.octets += n; log(`+${fmt(n)} octets · ${r.gift.msg || 'enchères'}`); typeof sfx === 'function' && sfx('coin'); } catch {}
  }
  NET.gifts = NET.gifts.filter((x) => x.type !== 'octets');
  if (G) { save(); hud(); }
}
async function addFriend(id) {
  if (!logged()) return authBox('signup', 'Crée un compte (ou connecte-toi) pour ajouter des ami·es.');
  try { const r = await api('friends/add', 'POST', { to: id }); log(r.status === 'friends' ? 'Vous êtes ami·es !' : 'Demande d’ami·e envoyée'); await refreshMe(); rerender(); } catch (e) { log(e.message); }
}
async function friendAct(path, body, msg) { try { await api(path, 'POST', body); if (msg) log(msg); await refreshMe(); rerender(); } catch (e) { log(e.message); } }
function rerender() { if (view === 'friends') renderFriends(); else if (view === 'profile') renderProfile(); }
function invite() {
  const link = inviteLink();
  openModal(`<h3>Inviter un·e ami·e</h3><p>Envoie ce lien. En l’ouvrant, ton ami·e tombe sur ton profil et peut t’ajouter.</p><input type="text" readonly id="m-link" value="${esc(link)}">
    <div class="acts"><button class="btn" id="m-x">Fermer</button>${navigator.share ? '<button class="btn" id="m-share">Partager</button>' : ''}<button class="btn green" id="m-copy">Copier le lien</button></div>`);
  $('#m-x').onclick = closeModal;
  $('#m-copy').onclick = () => navigator.clipboard?.writeText(link).then(() => ($('#m-copy').textContent = 'Copié !')).catch(() => $('#m-link').select());
  if ($('#m-share')) $('#m-share').onclick = () => navigator.share({ title: 'aquarium.ascii', text: `Viens voir mes poissons ASCII ! Ajoute-moi : ${NET.me.name}`, url: link }).catch(() => {});
}

// ---------------------------------------------------------------- fish gifts
function giftPicker(to) {
  const c = NET.friends.find((x) => x.id === to); if (!c) return;
  if (!G.fish.length) return openModal(`<h3>Aucun poisson</h3><p>Fais d’abord éclore un œuf !</p><div class="acts"><button class="btn" id="m-x">OK</button></div>`), ($('#m-x').onclick = closeModal);
  openModal(`<h3>Envoyer à ${esc(c.name)}</h3><p>Le poisson quitte ton aquarium et arrive dans sa boîte à cadeaux. Sa photo reste dans ta chambre.</p>
    <div class="pickfish">${G.fish.map((f) => `<button data-gf="${f.id}"><canvas data-paint="${f.id}"></canvas><b>${esc(fname(f))}</b><small>${esc(spName(f))}</small></button>`).join('')}</div>
    <input type="text" id="g-msg" maxlength="120" placeholder="Un petit mot (optionnel)">
    <div class="acts"><button class="btn" id="m-x">Annuler</button></div>`);
  paintAll('#modal-box', (id) => G.fish.find((f) => f.id === id));
  $('#m-x').onclick = closeModal;
  document.querySelectorAll('[data-gf]').forEach((b) => (b.onclick = async () => {
    const f = G.fish.find((x) => x.id === b.dataset.gf); if (!f) return;
    b.disabled = true;
    try {
      await api('gift', 'POST', { to, fish: { ...fishLite(f), fed: f.fed || 0 }, msg: $('#g-msg').value });
      G.fish = G.fish.filter((x) => x !== f); live.delete(f.id); G.sent++;
      if (G.showcase) G.showcase = G.showcase.filter((id) => id !== f.id);
      const w = G.wall.find((x) => x.id === f.id); if (w) w.status = 'offert·e à ' + c.name;
      save(); hud(); upload(true); closeModal(); log(`${f.name} est parti·e chez ${c.name} !`); rerender();
    } catch (e) { b.disabled = false; log(e.message); closeModal(); }
  }));
}
// ---------------------------------------------------------------- trades
function tradePicker(u, i) { const w = (u.profile?.showcase || [])[i]; if (w) tradeFor(u, w); }
function tradeFor(u, want) {
  if (!want || !want.sp) return;
  if (!logged()) return authBox('signup');
  if (!G.fish.length) return openModal(`<h3>Aucun poisson à proposer</h3><p>Fais d’abord éclore un œuf !</p><div class="acts"><button class="btn" id="m-x">OK</button></div>`), ($('#m-x').onclick = closeModal);
  const ws = SPECIES_BY_ID[want.sp];
  openModal(`<h3>Échanger avec ${esc(u.name)}</h3>
    <div class="swap"><div><canvas id="t-want"></canvas><b>${esc(fname(want))}</b><small>${esc(ws?.name || '?')} · <span style="color:${RARITIES[ws?.r || 'C'].color}">${RARITIES[ws?.r || 'C'].name}</span></small></div></div>
    <p>Choisis le poisson que tu proposes en échange. Il part tout de suite. Si ${esc(u.name)} refuse, il te revient dans tes cadeaux.</p>
    <div class="pickfish">${G.fish.map((f) => { const r = SPECIES_BY_ID[f.sp].r; return `<button data-tf="${f.id}"><canvas data-paint="${f.id}"></canvas><b>${esc(fname(f))}</b><small>${esc(spName(f))}</small><small style="color:${RARITIES[r].color}">${RARITIES[r].name}</small></button>`; }).join('')}</div>
    <input type="text" id="t-msg" maxlength="120" placeholder="Un petit mot (optionnel)">
    <div class="acts"><button class="btn" id="m-x">Annuler</button></div>`);
  paintFish($('#t-want'), want); paintAll('#modal-box', (id) => G.fish.find((f) => f.id === id));
  $('#m-x').onclick = closeModal;
  document.querySelectorAll('[data-tf]').forEach((b) => (b.onclick = async () => {
    const f = G.fish.find((x) => x.id === b.dataset.tf); if (!f) return;
    b.disabled = true;
    try {
      await api('trade', 'POST', { to: u.id, want: want.sp, fish: { ...fishLite(f), fed: f.fed || 0 }, msg: $('#t-msg').value });
      G.fish = G.fish.filter((x) => x !== f); live.delete(f.id);
      if (G.showcase) G.showcase = G.showcase.filter((id) => id !== f.id);
      const w = G.wall.find((x) => x.id === f.id); if (w) w.status = 'proposé·e en échange à ' + u.name;
      save(); hud(); upload(true); closeModal(); log(`Proposition envoyée à ${u.name} : ${fname(f)} contre ${fname(want)}`); rerender();
    } catch (e) { b.disabled = false; log(e.message); closeModal(); }
  }));
}
async function tradeAnswer(id, yes) {
  const t = (NET.trades || []).find((x) => x.id === id); if (!t) return;
  const mine = G.fish.find((f) => f.sp === t.want.sp);
  if (yes && !mine) return log('Tu n’as plus ce poisson');
  try {
    await api(yes ? 'trade/accept' : 'trade/decline', 'POST', { id, fish: yes ? { ...fishLite(mine), id: mine.id, sp: mine.sp, fed: mine.fed || 0 } : undefined });
    NET.trades = NET.trades.filter((x) => x.id !== id);
    if (yes) {
      const o = t.give, T = G.tanks.find((x) => x.id === mine.tank) || cur();
      G.fish = G.fish.filter((x) => x !== mine); live.delete(mine.id);
      if (G.showcase) G.showcase = G.showcase.filter((x) => x !== mine.id);
      const w = G.wall.find((x) => x.id === mine.id); if (w) w.status = 'échangé·e avec ' + t.fromName;
      const f = { id: uid(), tank: T.id, sp: SPECIES_BY_ID[o.sp] ? o.sp : mine.sp, mut: MUTATIONS[o.mut] ? o.mut : null, alt: !!o.alt, jit: clamp(+o.jit || 0, -20, 20), seed: +o.seed || 1, size: clamp(+o.size || 1, 0.8, 1.2), growth: clamp(+o.growth || 0.1, 0.04, 1), name: String(o.name || 'Échange').slice(0, 20), fed: +o.fed || 0, born: now(), from: t.fromName };
      f.reg = true; G.fish.push(f); G.codex[f.sp] = true; takePhoto(f, true);
      log(`Échange fait : ${f.name} arrive de chez ${t.fromName} !`);
      openModal(`<h3>Échange réussi !</h3><p><b>${esc(fname(f))}</b> (${esc(spName(f))}) a rejoint ${esc(tankName(T))}. ${esc(mine.name)} part chez ${esc(t.fromName)}.</p><canvas id="m-fish"></canvas><div class="acts"><button class="btn pink" id="m-x">Voir l’aquarium</button></div>`);
      paintFish($('#m-fish'), f); $('#m-x').onclick = () => { closeModal(); G.cur = T.id; go('aqua'); };
    } else log(`Proposition de ${t.fromName} refusée, son poisson lui revient.`);
    save(); hud(); upload(true); renderFriends();
  } catch (e) { log(e.message); await refreshMe(); renderFriends(); }
}
async function claimGift(id) {
  const gi = NET.gifts.find((x) => x.id === id);
  if (gi && gi.type === 'egg') {
    try {
      const { gift: g } = await api('gift/claim', 'POST', { id }), e = g.egg || {};
      G.inv.push({ id: uid(), tier: EGG_TIERS.some((x) => x.id === e.tier) ? e.tier : 'e2', hue: +e.hue || 200, pat: e.pat || 'stripes', name: String(e.name || 'Œuf de parrainage').slice(0, 40) });
      NET.gifts = NET.gifts.filter((x) => x.id !== id);
      log('Œuf de parrainage ajouté à tes œufs !'); save(); hud(); upload(true); renderFriends();
    } catch (e) { log(e.message); await refreshMe(); renderFriends(); }
    return;
  }
  const T = used(cur()) < cur().cap ? cur() : G.tanks.find((x) => used(x) < x.cap);
  if (!T) return openModal(`<h3>Plus de place</h3><p>Tous tes aquariums sont pleins. Libère une place puis reviens accueillir ton cadeau.</p><div class="acts"><button class="btn" id="m-x">OK</button></div>`), ($('#m-x').onclick = closeModal);
  try {
    const { gift: g } = await api('gift/claim', 'POST', { id }), o = g.fish;
    if (!SPECIES_BY_ID[o.sp]) throw new Error('Espèce inconnue');
    const f = { id: uid(), tank: T.id, sp: o.sp, mut: MUTATIONS[o.mut] ? o.mut : null, alt: !!o.alt, jit: clamp(+o.jit || 0, -20, 20), seed: +o.seed || 1, size: clamp(+o.size || 1, 0.8, 1.2), growth: clamp(+o.growth || 0.1, 0.04, 1), name: String(o.name || 'Cadeau').slice(0, 20), fed: +o.fed || 0, born: now(), from: g.from };
    f.reg = true; G.fish.push(f); G.codex[f.sp] = true; takePhoto(f, true);
    NET.gifts = NET.gifts.filter((x) => x.id !== id);
    log(`${f.name} est arrivé·e de chez ${g.from} !`); save(); hud(); upload(true); renderFriends();
    openModal(`<h3>Bienvenue ${esc(fname(f))} !</h3><p>Un cadeau de <b>${esc(g.from)}</b>. ${esc(spName(f))} a rejoint ${esc(tankName(T))}.</p><canvas id="m-fish"></canvas><div class="acts"><button class="btn pink" id="m-x">Voir l’aquarium</button></div>`);
    paintFish($('#m-fish'), f);
    $('#m-x').onclick = () => { closeModal(); G.cur = T.id; go('aqua'); };
  } catch (e) { log(e.message); await refreshMe(); renderFriends(); }
}

// ---------------------------------------------------------------- profiles
let profId = null, profData = null;
async function openProfile(id) {
  profId = id; profData = null; go('profile');
  try { profData = (await api('u/' + encodeURIComponent(id))).user; } catch (e) { profData = { error: e.message }; }
  if (view === 'profile' && profId === id) renderProfile();
}
function renderProfile() {
  const el = $('#v-profile');
  if (!profData) { el.innerHTML = '<div><p class="sub">Chargement du profil…</p></div>'; return; }
  if (profData.error) { el.innerHTML = `<div><h2>Oups</h2><p class="sub">${esc(profData.error)}</p><button class="btn" data-back>Retour</button></div>`; return; }
  const u = profData, mine = logged() && u.id === NET.me.id;
  const p = mine ? myProfile() : u.profile || { fish: 0, species: 0, total: SPECIES.length, tanks: [], showcase: [] };
  const rel = !logged() ? '' : NET.friends.some((x) => x.id === u.id) ? 'friend' : NET.reqIn.some((x) => x.id === u.id) ? 'in' : NET.reqOut.some((x) => x.id === u.id) ? 'out' : '';
  const actions = mine ? `<button class="btn gold" id="inv2">Inviter des ami·es</button>`
    : rel === 'friend' ? `<span class="tag ok">Ami·e ✓</span><button class="btn pink" data-gift-to="${esc(u.id)}">Envoyer un poisson</button><button class="btn small" data-rm="${esc(u.id)}">Retirer</button>`
    : rel === 'in' ? `<button class="btn green" data-acc="${esc(u.id)}">Accepter sa demande</button>`
    : rel === 'out' ? '<span class="tag">Demande envoyée</span>' : `<button class="btn pink" data-add="${esc(u.id)}">Ajouter en ami·e</button>`;
  const sc = p.showcase || [];
  el.innerHTML = `<div>
    <button class="btn small" data-back>← Ami·es</button>
    <div class="phead"><canvas id="p-av"></canvas><div class="pinfo">
      <h1>${esc(u.name)}</h1>
      <div class="row">${b42(u)}<span class="meta">membre depuis ${new Date(u.since).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })} · vu·e ${ago(u.seen)}</span></div>
      ${u.bio ? `<p class="bio">${esc(u.bio)}</p>` : mine ? '<p class="bio dim">Ajoute une petite bio plus bas</p>' : ''}
      <div class="row">${actions}</div></div></div>
    <div class="ptiles">
      <div><b>${p.fish}</b><small>poisson${p.fish > 1 ? 's' : ''}</small></div>
      <div><b>${p.species}<i>/${p.total || SPECIES.length}</i></b><small>espèces découvertes</small></div>
      <div><b>${(p.tanks || []).length}</b><small>aquarium${(p.tanks || []).length > 1 ? 's' : ''}</small></div>
      <div><b>${u.friends}</b><small>ami·e${u.friends > 1 ? 's' : ''}</small></div>
    </div>
    <h2>${mine ? 'Ma vitrine' : 'Sa vitrine'}</h2>
    <p class="sub">${mine ? (G.showcase && G.showcase.length ? 'Les poissons que tu as choisi de montrer.' : 'Tes poissons les plus précieux, choisis automatiquement. Tu peux choisir toi-même plus bas.') : 'Ses plus beaux poissons.'}</p>
    <div class="vitrine">${sc.map((f, i) => { const R = RARITIES[f.r || SPECIES_BY_ID[f.sp]?.r] || RARITIES.C, mu = f.mut && MUTATIONS[f.mut]; return `
      <div class="vfish" style="--rc:${R.color}"><canvas data-vf="${i}"></canvas><b>${esc(fname(f))}</b><small>${esc(SPECIES_BY_ID[f.sp]?.name || '?')}</small>
      <div class="row"><span class="tag" style="color:${R.color}">${R.name}</span>${mu ? `<span class="tag" style="color:${mu.color}">${mu.name}</span>` : ''}${!mine && rel === 'friend' && f.id ? `<button class="btn small pink" data-trade="${i}">Proposer un échange</button>` : ''}</div></div>`; }).join('') || '<p class="sub">Vitrine vide pour l’instant.</p>'}</div>
    ${(p.tanks || []).length ? `<h2>${mine ? 'Mes aquariums' : 'Ses aquariums'} · ${p.tanks.length}</h2><div class="ptanks">${p.tanks.map((t, i) => `
      <div class="ptank">${mine ? `<canvas class="tlive" data-ltank="${i}"></canvas>` : `<canvas class="tankprev" data-ptank="${i}"></canvas>`}
        <div class="ptinfo"><div><b>${esc(t.name || TANKS[t.type]?.name || t.type)}</b><small>${esc(TANK_SKINS[t.skin]?.name || 'Classique')} · ${t.n}${t.cap ? '/' + t.cap : ''} poisson${t.n > 1 ? 's' : ''}</small></div>${mine ? `<button class="btn small" data-gotank="${i}">Y aller</button>` : ''}</div>
        ${!mine && (t.fish || []).length ? `<div class="ptfish">${t.fish.map((f, j) => `<canvas title="${esc(fname(f))}" data-ptf="${i}-${j}"></canvas>`).join('')}</div>` : ''}
      </div>`).join('')}</div>` : ''}
    ${mine ? `<h2>Modifier mon profil</h2>
      <form id="p-edit" class="form wide">
        <label>Bio<input type="text" name="bio" maxlength="140" value="${esc(u.bio)}" placeholder="ex : collectionneuse de poissons glitchés"></label>
        <label class="no42">Login 42 <small>(si tu es à 42 : tes potes pourront te trouver avec)</small><input type="text" name="login42" maxlength="20" value="${esc(u.login42 || '')}" placeholder="ex : jdupont" autocapitalize="off" spellcheck="false"></label>
        <p class="err" id="p-err"></p><div class="row"><button class="btn pink">Enregistrer</button></div></form>
      <div class="l42box only42">${u.login42 && u.v42
        ? `<p><b class="m42">42</b> Compte 42 lié : <b>${esc(u.login42)}</b> ✓<br><small>Tu peux te connecter avec « Continuer avec 42 », et tes potes te trouvent avec ton login.</small></p>${NET.me.hasPass ? '<button class="btn small" id="unlink42">Délier</button>' : '<small>Pour le délier, ajoute d’abord un mot de passe ci-dessous.</small>'}`
        : `<p><b class="m42">42</b> Tu es à 42 ? Lie ton compte pour te connecter avec 42 et que tes potes te trouvent avec ton login.</p><button class="btn btn42" data-42="link"><b class="m42">42</b> Lier mon compte 42</button>`}</div>
      <h2>${NET.me.hasPass ? 'Changer mon mot de passe' : 'Ajouter un mot de passe'}</h2>
      <p class="sub">${NET.me.hasPass ? 'Pour te connecter avec ton pseudo.' : `Ton compte se connecte avec 42. Avec un mot de passe, tu pourras aussi te connecter avec ton pseudo <b>${esc(u.name)}</b>.`}</p>
      <form id="p-pass" class="form wide">
        ${NET.me.hasPass ? '<label>Mot de passe actuel<input type="password" name="oldPass" autocomplete="current-password" required></label>' : ''}
        <input type="text" name="username" value="${esc(u.name)}" autocomplete="username" hidden>
        <label>Nouveau mot de passe<input type="password" name="newPass" autocomplete="new-password" minlength="6" required></label>
        <p class="err" id="pp-err"></p><div class="row"><button class="btn">Enregistrer le mot de passe</button></div></form>
      <h2>Choisir ma vitrine</h2><p class="sub">Touche jusqu’à 6 poissons à montrer (sinon on prend les plus précieux).</p>
      <div class="pickfish wide">${G.fish.map((f) => `<button data-pin="${f.id}" class="${(G.showcase || []).includes(f.id) ? 'on' : ''}"><canvas data-paint="${f.id}"></canvas><b>${esc(fname(f))}</b><small>${esc(spName(f))}</small></button>`).join('') || '<p class="sub">Pas encore de poissons.</p>'}</div>
      <p style="margin-top:28px"><button class="btn" id="logout">Me déconnecter</button></p>` : ''}
  </div>`;
  requestAnimationFrame(() => {
    const best = sc[0];
    const av = $('#p-av'); if (av) { if (best && SPECIES_BY_ID[best.sp]) paintFish(av, best, { bg: '#1d1733', bg2: '#3a2a66' }); else { const F = fitCanvas(av); if (F) { F.c.fillStyle = '#2a2148'; F.c.fillRect(0, 0, F.w, F.h); F.c.fillStyle = '#ff6fb1'; F.c.font = `900 ${F.h * 0.5}px ${UI}`; F.c.textAlign = 'center'; F.c.textBaseline = 'middle'; F.c.fillText(u.name[0].toUpperCase(), F.w / 2, F.h / 2); } } }
    document.querySelectorAll('#v-profile [data-vf]').forEach((cv) => { const f = sc[+cv.dataset.vf]; if (f && SPECIES_BY_ID[f.sp]) paintFish(cv, f); });
    document.querySelectorAll('#v-profile [data-ptf]').forEach((cv) => { const [ti, fi] = cv.dataset.ptf.split('-').map(Number), f = p.tanks[ti]?.fish?.[fi]; if (f && SPECIES_BY_ID[f.sp]) paintFish(cv, f); });
    if (mine) { const loop = (ts) => { const cvs = document.querySelectorAll('#v-profile [data-ltank]'); if (!cvs.length) return; cvs.forEach((cv) => { const T = G.tanks[+cv.dataset.ltank]; if (T) drawTankSnap(cv, T, ts / 1000); }); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
    document.querySelectorAll('#v-profile [data-ptank]').forEach((cv) => { const t = p.tanks[+cv.dataset.ptank]; if (TANKS[t.type]) paintTankPreview(cv, t.type, TANK_SKINS[t.skin] ? t.skin : 'classique'); });
  });
  if (mine) paintAll('#v-profile', (id) => G.fish.find((f) => f.id === id));
}
$('#v-profile').addEventListener('click', async (ev) => {
  const t = ev.target.closest('button, a'); if (!t) return;
  const d = t.dataset;
  if ('back' in d) return go('friends');
  if (t.id === 'inv2') return invite();
  if (t.id === 'logout') return confirmBox('Te déconnecter ?', 'Ta partie reste sur cet appareil et sur ton compte.', 'Déconnexion', async () => { await upload(true); try { await api('logout', 'POST'); } catch {} setToken(null); location.reload(); });
  if (d.add) return addFriend(d.add);
  if (d.acc) return friendAct('friends/accept', { from: d.acc }, 'Vous êtes ami·es !');
  if (d.rm) return confirmBox('Retirer cet·te ami·e ?', '', 'Retirer', () => friendAct('friends/remove', { who: d.rm }));
  if (d.giftTo) return giftPicker(d.giftTo);
  if (d.trade) return tradePicker(profData, +d.trade);
  if (d.gotank) { const T = G.tanks[+d.gotank]; if (T) { G.cur = T.id; go('aqua'); } return; }
  if (d.pin) {
    G.showcase = G.showcase || [];
    if (G.showcase.includes(d.pin)) G.showcase = G.showcase.filter((x) => x !== d.pin);
    else if (G.showcase.length < 6) G.showcase.push(d.pin);
    else return log('6 poissons maximum dans la vitrine');
    save(); upload(true); const y = $('#v-profile').scrollTop; renderProfile(); $('#v-profile').scrollTop = y;
  }
});
$('#v-profile').addEventListener('submit', async (ev) => {
  if (ev.target.id === 'p-pass') {
    ev.preventDefault(); const fd = Object.fromEntries(new FormData(ev.target)); delete fd.username;
    try { const r = await api('me', 'POST', fd); NET.me = r.me; profData = r.me; log('Mot de passe enregistré'); renderProfile(); }
    catch (e) { $('#pp-err').textContent = e.message; }
    return;
  }
  if (ev.target.id !== 'p-edit') return; ev.preventDefault();
  const fd = Object.fromEntries(new FormData(ev.target));
  try { const r = await api('me', 'POST', fd); NET.me = r.me; profData = r.me; log('Profil enregistré'); renderProfile(); meChip(); }
  catch (e) { $('#p-err').textContent = e.message; }
});

// ---------------------------------------------------------------- invite links: ?ami=name
let pendingInvite = null;
(function readInvite() {
  const q = new URLSearchParams(location.search), a = q.get('ami');
  if (!a) return;
  history.replaceState(null, '', location.pathname);
  if (G) openProfile(a.toLowerCase()); else pendingInvite = a.toLowerCase();
})();
if ($('#land-auth')) window.landingReady();
meChip();
if (H42 && H42.tok) afterLogin(H42.isNew).catch(() => syncAtStart()); else syncAtStart();
if (H42 && H42.err) setTimeout(() => { openModal(`<h3>Connexion 42</h3><p>${esc(H42.err)}</p><div class="acts"><button class="btn pink" id="m-x">OK</button></div>`); $('#m-x').onclick = closeModal; }, 400);
if (H42 && H42.linked) refreshMe().then(() => { meChip(); log(`Compte 42 lié : ${H42.linked} ✓`); if (NET.me) openProfile(NET.me.id); });

// ---------------------------------------------------------------- referral ("parrainage")
const REF_DAYS = 7;
function refBox() {
  const me = NET.me, canEnter = !me.refBy && now() - me.since < REF_DAYS * 864e5;
  return `<div class="refbox">
    <div><h3>Parraine un·e pote</h3><p class="sub">Quand ton pote s’inscrit avec ton code, <b>vous gagnez chacun·e un œuf</b> et vous devenez ami·es.</p>
      <div class="row"><span class="code">${esc(me.id.toUpperCase())}</span><button class="btn pink small" id="ref-copy">Copier mon lien</button><span class="meta">${me.refs || 0} filleul·e${(me.refs || 0) > 1 ? 's' : ''}</span></div></div>
    ${canEnter ? `<div class="refin"><p class="sub">On t’a donné un code ?</p><div class="row"><input type="text" id="ref-in" placeholder="Code de parrainage" autocapitalize="off" spellcheck="false"><button class="btn small" id="ref-go">Valider</button></div></div>` : ''}
  </div>`;
}
async function useRefCode(code, done) {
  code = String(code || '').trim();
  if (!code) return;
  try {
    const r = await api('referral', 'POST', { code });
    if (G) { G.inv.push({ id: uid(), tier: r.egg.tier, hue: r.egg.hue, pat: r.egg.pat, name: r.egg.name }); save(); hud(); upload(true); }
    NET.me.refBy = code; await refreshMe();
    done(`Code de ${r.from} validé : un œuf de parrainage pour toi, et un pour ${r.from} !`, r);
  } catch (e) { done(e.message, null); }
}
