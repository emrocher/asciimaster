// The six sections of the game.
import { S, $, toast, modal, confirmBox, setMe, removeCopies, sellPrice, fmt, coin, ago, logout, start42 } from './main.js';
import { api } from './api.js';
import { cardHTML, ghostHTML, esc, cardNo } from './card.js';
import { CARD, CARDS, COLLECTIONS, COLLECTION } from '../shared/catalog.js';
import { RARITIES, RARITY, levelOf, xpFor } from '../shared/rules.js';
import { openBooster, packHTML, MATERIAL } from './opening.js';
import { soundOn, setSound, sfx } from './sfx.js';
import { adBanner, bindAdBanner } from './ads.js';
import { friends, player, trades, socialTabs, showcaseHTML, editShowcase } from './social.js';

const rarRank = (id) => RARITY[CARD[id].r].rank;
const ownedIds = () => [...S.byCard.keys()].filter((id) => CARD[id]);
const plural = (n, one, many) => `${fmt(n)} ${n > 1 ? many : one}`;

// ================================================================ Accueil
async function home(el) {
  const me = S.me, owned = ownedIds().length;
  const recent = [...S.copies].sort((a, b) => b.id - a.id).slice(0, 12);
  el.innerHTML = `
    <section class="panel hero">
      <div>
        <h1>Salut ${esc(me.name)} !</h1>
        <p class="sub">${owned ? `Tu as ${plural(owned, 'carte différente', 'cartes différentes')} sur ${CARDS.length}.` : 'Ta collection est vide pour l’instant. Ouvre ton premier booster !'}</p>
        <div class="hero-stats">
          <div><b>${fmt(me.octets)}</b><small>Octets</small></div>
          <div><b>${Math.round(owned / CARDS.length * 100)} %</b><small>de l’album</small></div>
          <div><b>${fmt(me.stats.copies)}</b><small>cartes en tout</small></div>
        </div>
      </div>
      <a class="btn gold big" href="#/boutique">Ouvrir un booster</a>
    </section>
    ${stockBox()}
    <div id="adslot" style="margin-top:18px">${adBanner()}</div>
    <div class="cols2">
      <section class="panel daily">${dailyBox()}</section>
      <section class="panel"><h3 style="font-size:19px">Les dernières grosses sorties</h3><ul class="feed" id="feed"><li class="sub">Chargement…</li></ul></section>
    </div>
    <div class="section-h"><h2>Tes dernières cartes</h2>${recent.length ? '<a href="#/collection">Voir l’album →</a>' : ''}</div>
    ${recent.length ? `<div class="strip tilt-zone">${recent.map((c) => cardHTML(c.card, { serial: c.serial })).join('')}</div>` : '<div class="panel empty">Rien encore. Ton premier booster t’attend dans la boutique.</div>'}`;
  bindDaily(el);
  bindStock(el, () => { if (el.isConnected) home(el); });
  bindAdBanner(el.querySelector('#adslot'), () => { if (el.querySelector('#adslot')) home(el); });
  el.querySelectorAll('.strip .card').forEach((c) => (c.onclick = () => detail(c.dataset.card)));
  try {
    const f = await api('feed');
    $('#feed').innerHTML = f.pulls.length ? f.pulls.map((p) => `<li><span class="r-dot rc-${p.r}"></span><span><span>${esc(p.who)}</span> a eu <b>${esc(CARD[p.card]?.name || p.card)}</b> #${p.serial}</span><time>${ago(p.at)}</time></li>`).join('')
      : `<li class="sub">Personne n’a encore tiré d’épique. ${fmt(f.boosters)} booster${f.boosters > 1 ? 's' : ''} ouvert${f.boosters > 1 ? 's' : ''} par ${plural(f.players, 'joueur·se', 'joueur·ses')}.</li>`;
  } catch { $('#feed').innerHTML = '<li class="sub">Impossible de charger les actus.</li>'; }
}

// unopened boosters: bought to keep, or the gift of the day. Click one to open it.
const STOCK_SLOTS = 6;
function stockBox() {
  const P = S.me.packs || [], B = S.config.boosters;
  const slots = Math.max(STOCK_SLOTS, Math.ceil(P.length / STOCK_SLOTS) * STOCK_SLOTS);
  return `<section class="panel stock">
    <div class="stock-h"><h2>Tes boosters dispo <span class="stock-n ${P.length ? 'on' : ''}">${P.length}</span></h2>
      <a class="btn sm ghost" href="#/boutique">Boutique →</a></div>
    <p class="sub">${P.length ? 'Clique sur un booster pour l’ouvrir.' : 'Aucun booster en réserve. Le cadeau du jour arrive à chaque visite, et tu peux en acheter pour plus tard dans la boutique.'}</p>
    <div class="stock-grid tilt-zone">${Array.from({ length: slots }, (_, i) => {
      const p = P[i]; if (!p) return '<div class="slot"></div>';
      const bo = B.find((x) => x.id === p[1]); if (!bo) return '<div class="slot"></div>';
      return `<div class="slot full" data-stock="${p[0]}">${packHTML(bo)}${p[2] === 'gift' ? '<span class="ribbon">Cadeau</span>' : ''}</div>`;
    }).join('')}</div></section>`;
}
function bindStock(el, after) {
  el.querySelectorAll('[data-stock]').forEach((s) => (s.onclick = () => {
    const id = +s.dataset.stock, p = S.me.packs.find((x) => x[0] === id), bo = S.config.boosters.find((x) => x.id === p[1]);
    S.me.packs = S.me.packs.filter((x) => x[0] !== id);
    openBooster(bo, after, s.querySelector('.pack'), { res: api('pack/open', { pack: id }) });
    s.classList.remove('full'); s.innerHTML = '';
  }));
}

function dailyBox() {
  const me = S.me, d = me.daily, table = S.config.daily, done = d.ready ? me.streak % table.length : ((me.streak - 1) % table.length) + 1;
  return `<h3>Récompense du jour</h3>
    <p class="sub">${d.ready ? 'Passe chaque jour : la récompense grimpe jusqu’au 7e jour.' : 'Déjà récupérée. Reviens demain pour continuer ta série !'}</p>
    <div class="days">${table.map((n, i) => `<div class="day ${i < done ? 'done' : ''} ${d.ready && i === done ? 'next' : ''}">+${n}<small>J${i + 1}</small></div>`).join('')}</div>
    <button class="btn gold" data-daily ${d.ready ? '' : 'disabled'}>${d.ready ? `Récupérer +${d.next} ${coin()}` : 'À demain !'}</button>`;
}
function bindDaily(el) {
  const b = el.querySelector('[data-daily]'); if (!b) return;
  b.onclick = async () => {
    b.disabled = true;
    try { const r = await api('daily', {}); sfx.coin(); setMe(r.me); toast(`+${r.amount} Octets ! Série de ${r.streak} jour${r.streak > 1 ? 's' : ''}.`); b.closest('.daily').innerHTML = dailyBox(); }
    catch (e) { toast(e.message, true); b.disabled = false; }
  };
}

// ================================================================ Collection
const FILTERS = [['all', 'Toutes'], ['own', 'Obtenues'], ['miss', 'Manquantes'], ['dup', 'Doublons']];
let colState = { f: 'all', sort: 'num' };
function colStats(colId) {
  const cards = colId ? COLLECTION[colId].cards : CARDS, per = {};
  for (const r of RARITIES) per[r.code] = { own: 0, all: 0 };
  let own = 0;
  for (const c of cards) { per[c.r].all++; if (S.byCard.has(c.id)) { per[c.r].own++; own++; } }
  return { own, all: cards.length, per, pct: Math.floor((own / cards.length) * 100) };
}
function dupes(colId) {
  const out = [];
  for (const [id, list] of S.byCard) {
    if (colId && CARD[id]?.col !== colId) continue;
    const free = list.filter((c) => c.state === 'album').sort((a, b) => a.serial - b.serial);
    const keep = list.length - free.length > 0 ? 0 : 1; // a card on the market already counts as the one you keep
    out.push(...free.slice(keep));
  }
  return out;
}
async function collection(el, [colId]) {
  if (colId && !COLLECTION[colId]) colId = null;
  const col = colId ? COLLECTION[colId] : null, st = colStats(colId), dup = dupes(colId);
  const dupGain = dup.reduce((s, c) => s + sellPrice(CARD[c.card].r), 0);
  let list = (col ? col.cards.map((c) => ({ ...c, col: col.id })) : CARDS).slice();
  if (colState.f === 'own') list = list.filter((c) => S.byCard.has(c.id));
  if (colState.f === 'miss') list = list.filter((c) => !S.byCard.has(c.id));
  if (colState.f === 'dup') list = list.filter((c) => (S.byCard.get(c.id)?.length || 0) > 1);
  if (colState.sort === 'rar') list.sort((a, b) => rarRank(b.id) - rarRank(a.id));
  el.innerHTML = `
    <div class="col-tabs">
      <a class="col-tab ${!col ? 'on' : ''}" href="#/collection" style="--hue:255"><span class="ic">∀</span><span><b>Tout l’album</b><small>${colStats().own}/${CARDS.length}</small></span></a>
      ${COLLECTIONS.map((c) => { const s = colStats(c.id); return `<a class="col-tab ${col?.id === c.id ? 'on' : ''}" href="#/collection/${c.id}" style="--hue:${c.hue}"><span class="ic">${esc(c.icon)}</span><span><b>${esc(c.name)}</b><small>${s.own}/${s.all} · ${s.pct} %</small></span></a>`; }).join('')}
    </div>
    <section class="panel col-head" style="--hue:${col ? col.hue : 255}">
      <div class="ring" style="--p:${st.pct}%"><b>${st.pct}%</b></div>
      <div><h2>${col ? esc(col.name) : 'Tout l’album'}</h2><p class="sub">${col ? esc(col.blurb) + ' ' : ''}${st.own} sur ${st.all} cartes.</p>
        <div class="rar-counts">${RARITIES.map((r) => `<span><i class="r-dot rc-${r.code}"></i>${r.plural} <b>${st.per[r.code].own}/${st.per[r.code].all}</b></span>`).join('')}</div></div>
      <div class="col-acts">${dup.length ? `<button class="btn" data-selldup>Vendre ${plural(dup.length, 'doublon', 'doublons')} · +${dupGain} ${coin(1)}</button>` : ''}</div>
    </section>
    <div class="filters">${FILTERS.map(([k, l]) => `<button class="chip ${colState.f === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}
      <span style="flex:1"></span><button class="chip" data-sort>${colState.sort === 'num' ? 'Ordre : numéro' : 'Ordre : rareté'}</button></div>
    ${list.length ? `<div class="grid tilt-zone">${list.map((c) => { const l = S.byCard.get(c.id); return l ? cardHTML(c.id, { count: l.length }) : ghostHTML(c.id); }).join('')}</div>`
      : `<div class="panel empty">${colState.f === 'dup' ? 'Aucun doublon ici.' : colState.f === 'miss' ? 'Rien ne manque ici. Bravo !' : 'Aucune carte.'}</div>`}`;
  el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { colState.f = b.dataset.f; collection(el, [colId]); }));
  el.querySelector('[data-sort]').onclick = () => { colState.sort = colState.sort === 'num' ? 'rar' : 'num'; collection(el, [colId]); };
  el.querySelectorAll('.grid .card:not(.ghost)').forEach((c) => (c.onclick = () => detail(c.dataset.card, () => collection(el, [colId]))));
  el.querySelectorAll('.grid .card.ghost').forEach((c) => (c.onclick = () => toast(`Carte ${cardNo(c.dataset.ghost)} pas encore trouvée : ${RARITY[CARD[c.dataset.ghost].r].name.toLowerCase()}.`)));
  const sd = el.querySelector('[data-selldup]');
  if (sd) sd.onclick = () => sellCopies(dup, `Vendre ${plural(dup.length, 'doublon', 'doublons')} ?`, `Tu gardes un exemplaire de chaque carte (le plus petit numéro). Tu reçois <b>${dupGain} Octets</b>.`, () => collection(el, [colId]));
}

async function sellCopies(copies, title, text, after) {
  const gain = copies.reduce((s, c) => s + sellPrice(CARD[c.card].r), 0);
  if (!(await confirmBox(title, text, `Vendre · +${gain} ${coin(1)}`, 'gold'))) return;
  try {
    const r = await api('sell', { ids: copies.map((c) => c.id) });
    removeCopies(copies.map((c) => c.id)); setMe(r.me); sfx.coin();
    toast(`${plural(r.sold, 'carte vendue', 'cartes vendues')} : +${r.gain} Octets`);
    after?.();
  } catch (e) { toast(e.message, true); if (e.status === 409) location.reload(); }
}

// one card, big, with everything there is to know about it
export function detail(id, after) {
  const c = CARD[id], col = COLLECTION[c.col], rar = RARITY[c.r], L = col.labels, mine = (S.byCard.get(id) || []).slice().sort((a, b) => a.serial - b.serial);
  const free = mine.filter((x) => x.state === 'album'), price = sellPrice(c.r);
  const P = c.project;
  const m = modal(`<div class="sheet" style="--hue:${col.hue}">
    <button class="x" data-close aria-label="Fermer">✕</button>
    <div class="tilt-zone">${cardHTML(id, { serial: mine[0]?.serial })}</div>
    <div class="info">
      <h2>${esc(c.name)}</h2>
      <div class="tags"><span class="chip"><i class="r-dot rc-${c.r}"></i>${esc(rar.name)}</span><span class="chip">${esc(col.name)}</span>${c.cat ? `<span class="chip mono">${esc(c.cat)}</span>` : ''}<span class="chip mono">${cardNo(id)}</span></div>
      <p class="lead">${esc(c.desc)}</p>
      <dl>
        <div><dt>Utilité</dt><dd>${esc(c.use)}</dd></div>
        ${P ? `<div><dt>Le projet</dt><dd class="proj"><div><small>Cercle</small><b>${esc(P.cercle)}</b></div><div><small>Langage</small><b>${esc(P.lang)}</b></div><div><small>Équipe</small><b>${esc(P.team)}</b></div><div><small>Durée</small><b>${esc(P.time)}</b></div></dd></div>` : ''}
        <div><dt>${L.syntax}</dt><dd><pre class="syn">${esc(c.syntax)}</pre></dd></div>
        ${c.args?.length ? `<div><dt>${L.args}</dt><dd class="args">${c.args.map(([a, d]) => `<div><code>${esc(a)}</code><span>${esc(d)}</span></div>`).join('')}</dd></div>` : ''}
        ${c.ret && c.ret !== '-' ? `<div><dt>${L.ret}</dt><dd>${esc(c.ret)}</dd></div>` : ''}
        <div><dt>${L.ex}</dt><dd><pre>${esc(c.ex)}</pre></dd></div>
      </dl>
      <div class="own-box">
        ${mine.length ? `<b>Tu en as ${mine.length}</b><div class="copies">${mine.map((x) => `<span class="${x.state === 'auction' ? 'lock' : ''}" title="${x.state === 'auction' ? 'Aux enchères' : ''}">#${x.serial}${x.state === 'auction' ? ' · en vente' : ''}</span>`).join('')}</div>
        <div class="row" style="margin-top:14px">${free.length ? `<button class="btn sm" data-sell1>Vendre #${free[free.length - 1].serial} · +${price} ${coin(1)}</button>` : ''}
          ${free.length > 1 ? `<button class="btn sm ghost" data-selldups>Garder 1, vendre ${free.length - 1} · +${price * (free.length - 1)} ${coin(1)}</button>` : ''}</div>`
        : '<b>Pas encore dans ton album.</b>'}
      </div>
    </div></div>`);
  const s1 = m.el.querySelector('[data-sell1]'), sd = m.el.querySelector('[data-selldups]');
  const done = () => { m.close(); after?.(); };
  if (s1) s1.onclick = () => { const x = free[free.length - 1]; sellCopies([x], `Vendre ${esc(c.name)} #${x.serial} ?`, mine.length === 1 ? 'C’est ton seul exemplaire : la carte redeviendra manquante dans ton album.' : `Il t’en restera ${mine.length - 1}.`, done); };
  if (sd) sd.onclick = () => { const xs = free.slice(1); sellCopies(xs, `Vendre ${xs.length} ${esc(c.name)} ?`, `Tu gardes #${free[0].serial}.`, done); };
}

// ================================================================ Boutique
async function shop(el) {
  const B = S.config.boosters, R = S.config.rarities;
  const oddsBar = (b) => { const t = Object.values(b.odds).reduce((a, x) => a + x, 0); return `<div class="odds" title="Chances par carte">${R.map((r) => `<i class="rc-${r.code}" style="width:${(b.odds[r.code] || 0) / t * 100}%;background:var(--rc)"></i>`).join('')}</div>`; };
  el.innerHTML = `
    <div class="section-h" style="margin-top:6px"><div><h2 style="font-size:28px">Boutique</h2><p class="sub">Chaque booster contient ${B[0].size} cartes tirées au hasard par le serveur. Les doublons sont possibles.</p></div></div>
    <div id="adslot" style="margin-bottom:22px">${adBanner()}</div>
    <div class="packs tilt-zone">${B.map((b) => `<div class="pack-item">
      ${packHTML(b)}
      <div class="meta"><b>${esc(b.name)} <span class="mat">${esc((MATERIAL[b.id] || [, ''])[1])}</span></b><small>${esc(boosterDesc(b))}</small></div>
      ${oddsBar(b)}
      <div class="buy2"><button class="btn gold" data-buy="${esc(b.id)}" ${S.me.octets < b.price ? 'disabled' : ''}>Ouvrir · ${b.price} ${coin(1)}</button>
        <button class="btn ghost" data-keep="${esc(b.id)}" ${S.me.octets < b.price ? 'disabled' : ''} title="Acheter et garder dans ta réserve">Garder</button></div></div>`).join('')}</div>
    <div class="shop-note">
      <div class="panel"><h3>Chances par carte · Standard</h3><table class="odds-table">${R.map((r) => `<tr><td><i class="r-dot rc-${r.code}"></i> ${r.name}</td><td>${(B[0].odds[r.code] || 0).toLocaleString('fr-FR')} %</td></tr>`).join('')}</table></div>
      <div class="panel"><h3>Revente rapide</h3><table class="odds-table">${R.map((r) => `<tr><td><i class="r-dot rc-${r.code}"></i> ${r.name}</td><td>${r.sell} o</td></tr>`).join('')}</table></div>
      <div class="panel"><h3>Gagner des Octets</h3><p class="sub" style="line-height:1.6">Les pubs (${S.config.ads.perDay} par jour, ${S.config.ads.rewards.length} pubs = 1 booster), la récompense du jour (jusqu’à +${Math.max(...S.config.daily)}), la revente de tes doublons dans l’album. Bientôt : quiz, missions, succès et le marché entre joueur·ses.</p></div>
    </div>`;
  bindAdBanner(el.querySelector('#adslot'), () => shop(el));
  el.querySelectorAll('[data-buy], .pack[data-pack]').forEach((b) => (b.onclick = () => {
    const bo = B.find((x) => x.id === (b.dataset.buy || b.dataset.pack));
    if (S.me.octets < bo.price) return toast(`Il te faut ${bo.price} Octets. Regarde une pub, récupère ta récompense du jour ou vends des doublons.`, true);
    openBooster(bo, () => shop(el), b.closest('.pack-item')?.querySelector('.pack'));
  }));
  el.querySelectorAll('[data-keep]').forEach((b) => (b.onclick = async () => {
    const bo = B.find((x) => x.id === b.dataset.keep); b.disabled = true;
    try {
      const r = await api('buy', { booster: bo.id }); sfx.coin(); setMe(r.me);
      const pk = b.closest('.pack-item').querySelector('.pack'); pk.classList.add('stashed');
      toast(`Booster ${bo.name} rangé dans ta réserve (${r.me.packs.length}).`);
      setTimeout(() => el.isConnected && shop(el), 700);
    } catch (e) { toast(e.message, true); b.disabled = false; }
  }));
}
const boosterDesc = (b) => ({ std: 'Toutes les collections. Au moins une peu commune.', kernel: 'Une rare garantie, et bien plus de chances d’épique, de légendaire et de mythique.' }[b.id]
  || `${b.size} cartes de la collection ${COLLECTION[b.collection]?.name || ''}. Au moins une peu commune.`);

// ================================================================ Marché, Défis (next steps)
async function market(el) {
  el.innerHTML = `<div class="panel soon"><div class="big-ic">⇄</div><h2>Le marché arrive bientôt</h2>
    <p class="sub">Tu pourras mettre tes cartes aux enchères et acheter celles des autres.</p>
    <ul><li>Enchères avec durée limitée et prix de départ</li><li>Achat immédiat si le ou la vendeuse l’active</li><li>Une carte en vente est bloquée : impossible de la revendre ailleurs en même temps</li><li>Une petite commission sur chaque vente pour garder l’économie stable</li></ul></div>`;
}
async function challenges(el) {
  el.innerHTML = `<section class="panel daily" style="max-width:640px">${dailyBox()}</section>
    <div class="panel soon" style="margin-top:18px"><div class="big-ic">?</div><h2>Quiz et missions arrivent bientôt</h2>
    <p class="sub">Réponds à des questions sur tes cartes, remplis des objectifs du jour et débloque des succès pour gagner des Octets.</p></div>`;
  bindDaily(el);
}

// ================================================================ Profil
async function profile(el, [tab = 'ledger']) {
  const me = S.me, lv = levelOf(me.xp), p = ((me.xp - xpFor(lv)) / (xpFor(lv + 1) - xpFor(lv))) * 100;
  const st = colStats(), worth = S.copies.reduce((s, c) => s + sellPrice(CARD[c.card]?.r), 0);
  const best = ownedIds().sort((a, b) => rarRank(b) - rarRank(a) || a.localeCompare(b)).slice(0, 6);
  el.innerHTML = `${socialTabs('profil')}
    <section class="panel">
      <div class="prof-head"><div class="avatar">${esc(me.name.slice(0, 2).toUpperCase())}</div>
        <div style="flex:1;min-width:200px"><h1 style="font-size:28px">${esc(me.name)}</h1><p class="sub">Niveau ${lv} · ${fmt(me.xp)} XP${me.login42 ? ` · 42 : ${esc(me.login42)}` : ''} · depuis le ${new Date(me.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <div class="xpbar"><i style="width:${p.toFixed(1)}%"></i></div><p class="sub" style="font-size:13px;margin-top:6px">${fmt(xpFor(lv + 1) - me.xp)} XP avant le niveau ${lv + 1}</p></div>
        <div class="row">${me.v42 ? '' : '<button class="btn sm" data-link42>Lier mon compte 42</button>'}<button class="btn sm ghost" data-sound>${soundOn() ? 'Son : oui' : 'Son : non'}</button><button class="btn sm ghost danger" data-logout>Se déconnecter</button></div></div>
      <div class="stats">
        <div class="stat"><b>${fmt(me.octets)}</b><small>Octets</small></div>
        <div class="stat"><b>${st.own}/${st.all}</b><small>cartes différentes · ${st.pct} %</small></div>
        <div class="stat"><b>${fmt(me.stats.copies)}</b><small>cartes en tout</small></div>
        <div class="stat"><b>${fmt(worth)}</b><small>valeur de revente (Octets)</small></div>
      </div>
    </section>
    <div class="section-h"><h2>Ta vitrine</h2><button class="btn sm" data-vit>Modifier</button></div>
    ${showcaseHTML(S.me.showcase.map((id) => S.copies.find((c) => c.id === id)).filter(Boolean).map((c) => [c.id, c.card, c.serial]), true)}
    <div class="section-h"><h2>Tes cartes les plus rares</h2></div>
    ${best.length ? `<div class="strip tilt-zone">${best.map((id) => cardHTML(id, { serial: S.byCard.get(id)[0].serial })).join('')}</div>` : '<div class="panel empty">Pas encore de carte.</div>'}
    <div class="section-h"><h2>Historique</h2><div class="row"><a class="chip ${tab === 'ledger' ? 'on' : ''}" href="#/profil/ledger">Octets</a><a class="chip ${tab === 'openings' ? 'on' : ''}" href="#/profil/openings">Boosters</a></div></div>
    <section class="panel" id="hist"><p class="sub">Chargement…</p></section>`;
  el.querySelector('[data-logout]').onclick = logout;
  el.querySelector('[data-vit]').onclick = () => editShowcase(() => profile(el, [tab]));
  el.querySelectorAll('.vitrine .vslot').forEach((s) => (s.onclick = () => editShowcase(() => profile(el, [tab]))));
  const l42 = el.querySelector('[data-link42]'); if (l42) l42.onclick = () => start42('link');
  el.querySelector('[data-sound]').onclick = (e) => { setSound(!soundOn()); e.target.textContent = soundOn() ? 'Son : oui' : 'Son : non'; sfx.tap(); };
  el.querySelectorAll('.strip .card').forEach((c) => (c.onclick = () => detail(c.dataset.card)));
  const KIND = { welcome: 'Bienvenue', booster: 'Booster', quicksell: 'Revente rapide', daily: 'Récompense du jour' };
  const BN = Object.fromEntries(S.config.boosters.map((b) => [b.id, b.name]));
  try {
    if (tab === 'openings') {
      const { openings } = await api('history?type=openings');
      $('#hist').innerHTML = openings.length ? `<table class="ledger">${openings.map((o) => `<tr><td class="when">${ago(o.created_at)}</td><td><b>${esc(BN[o.booster_id] || o.booster_id)}</b></td>
        <td>${o.cards.map((c) => `<span class="chip" style="margin:2px;padding:4px 9px;font-size:12.5px"><i class="r-dot rc-${c.r}"></i>${esc(CARD[c.card]?.name || c.card)}</span>`).join('')}</td></tr>`).join('')}</table>` : '<p class="sub">Aucun booster ouvert.</p>';
    } else {
      const { ledger } = await api('history');
      $('#hist').innerHTML = `<table class="ledger">${ledger.map((l) => `<tr><td class="when">${ago(l.created_at)}</td><td>${esc(KIND[l.kind] || l.kind)}${l.kind === 'booster' ? ' ' + esc(BN[l.ref] || '') : l.ref && l.kind === 'quicksell' ? ' · ' + esc(l.ref) : ''}</td>
        <td class="amt ${l.delta > 0 ? 'plus' : 'minus'}">${l.delta > 0 ? '+' : ''}${fmt(l.delta)}</td><td class="bal">${fmt(l.balance)} o</td></tr>`).join('')}</table>`;
    }
  } catch (e) { $('#hist').innerHTML = `<p class="sub">${esc(e.message)}</p>`; }
}

export const VIEWS = { accueil: home, collection, boutique: shop, marche: market, defis: challenges, profil: profile, amis: friends, joueur: player, echanges: trades };
