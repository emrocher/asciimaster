'use strict';
// ============ the market: collectors (prices that move), auctions between players, the rarest fish ============
const MK = { tab: 'col', auctions: null, rarest: null, timer: null, loading: false };
const MK_TABS = [['col', 'Collectionneurs'], ['auc', 'Enchères'], ['top', 'Les plus rares']];

// ---------------------------------------------------------------- collectors: a mood that drifts with time
// each collector's mood is a sum of slow waves, so prices rise and fall over minutes and hours
function moodAt(c, t) {
  const p = hashStr(c.id) % 1000 / 1000 * Math.PI * 2, m = t / 60e3; // minutes
  return 1 + 0.17 * Math.sin(m / 9 * Math.PI * 2 + p) + 0.09 * Math.sin(m / 2.7 * Math.PI * 2 + p * 2.3) + 0.04 * Math.sin(m / 0.7 * Math.PI * 2 + p * 5.1);
}
const offerAt = (c, f, t) => Math.max(1, Math.round(fishValue(f) * c.like(f, SPECIES_BY_ID[f.sp]) * moodAt(c, t)));
// a collector sometimes asks for one of your fish; the request lasts a few minutes and its price drifts with their mood
const REQ_MAX = 3;
const reqPrice = (r, t) => { const f = G.fish.find((x) => x.id === r.fish), c = COLLECTORS.find((x) => x.id === r.c); return f && c ? Math.max(1, Math.round(fishValue(f) * r.k * moodAt(c, t))) : 0; };
function tickRequests() {
  if (!G) return false;
  const t = now(); let changed = false;
  G.creq = (G.creq || []).filter((r) => { const ok = r.until > t && G.fish.some((f) => f.id === r.fish); if (!ok) changed = true; return ok; });
  if (G.fish.length && G.creq.length < REQ_MAX && t >= (G.nextReq || 0)) {
    const free = COLLECTORS.filter((c) => !G.creq.some((r) => r.c === c.id)), c = free.length ? pick(free) : null;
    const fishes = G.fish.filter((f) => !G.creq.some((r) => r.fish === f.id));
    if (c && fishes.length) {
      // they go for the fish they like most, with a bit of luck
      const f = fishes.map((f) => [f, c.like(f, SPECIES_BY_ID[f.sp]) * rnd(0.6, 1.4)]).sort((a, b) => b[1] - a[1])[0][0];
      G.creq.push({ id: uid(), c: c.id, fish: f.id, k: c.like(f, SPECIES_BY_ID[f.sp]) * rnd(0.6, 1.35), at: t, until: t + rnd(4, 10) * 60e3, seen: false });
      changed = true;
    }
    G.nextReq = t + rnd(1.5, 5) * 60e3;
  }
  if (changed) save();
  marketDot();
  return changed;
}
function marketDot() { const on = !!G && (G.creq || []).some((r) => !r.seen); if (on) dotTab('sell'); else document.querySelector('#tabs [data-v="sell"] .dot')?.remove(); }
function reqCard(r, t) {
  const f = G.fish.find((x) => x.id === r.fish), c = COLLECTORS.find((x) => x.id === r.c); if (!f || !c) return '';
  const base = Math.round(fishValue(f)), p = reqPrice(r, t), prev = reqPrice(r, t - 60e3), pct = Math.round((p / base - 1) * 100);
  const pos = clamp(p / base / 2, 0.02, 0.98) * 100, verdict = pct >= 25 ? 'Excellente affaire' : pct >= 5 ? 'Bonne affaire' : pct > -5 ? 'Au prix normal' : pct > -25 ? 'Pas rentable' : 'Arnaque !';
  return `<div class="req ${pct >= 5 ? 'good' : pct > -5 ? 'even' : 'bad'}">
    <div class="rq-top"><span class="av">${esc(c.avatar)}</span><div><b>${esc(c.name)}</b> veut <b>${esc(fname(f))}</b><small>${esc(spName(f))} · ${stage(f.growth)} · expire dans <span data-rend="${r.until}">${left(r.until - t)}</span></small></div><canvas data-paint="${f.id}"></canvas></div>
    <div class="rq-price"><span>Sa proposition</span><b>${fmt(p)} o <i>${p > prev ? '▲' : p < prev ? '▼' : ''}</i></b><em>${verdict} · ${pct > 0 ? '+' : ''}${pct} %</em></div>
    <div class="vbar"><span class="vbase" style="left:50%"><small>valeur ~${fmt(base)} o</small></span><span class="vmark" style="left:${pos}%"></span></div>
    <div class="vscale"><span>0</span><span>${fmt(base * 2)} o</span></div>
    <div class="acts"><button class="btn" data-rno="${r.id}">Refuser</button><button class="btn ${pct >= 0 ? 'green' : ''}" data-ryes="${r.id}">Accepter · ${fmt(p)} o</button></div>
  </div>`;
}
function colHTML() {
  const t = now(), L = G.creq || [];
  L.forEach((r) => (r.seen = true)); save(); marketDot();
  const wait = Math.max(0, (G.nextReq || 0) - t);
  return `<p class="sub">Les collectionneurs passent de temps en temps et font une demande pour un de tes poissons. La barre montre où se situe leur prix par rapport à sa valeur : <span class="r">rouge</span> en dessous, <span class="g">vert</span> au-dessus. Leur prix bouge avec leur humeur tant que la demande est ouverte.</p>
    ${L.length ? `<div class="reqs">${L.map((r) => reqCard(r, t)).join('')}</div>` : `<div class="noreq"><p><b>Aucune demande pour l’instant.</b></p><p class="sub">${G.fish.length ? `Un·e collectionneur·euse devrait passer d’ici ${left(wait || 60e3)}.` : 'Il te faut des poissons pour attirer les collectionneurs.'}</p></div>`}
    <h2>Qui passe ?</h2>
    <div class="cols">${COLLECTORS.map((c) => { const m = Math.round((moodAt(c, t) - 1) * 100); return `<div class="col"><span class="av">${esc(c.avatar)}</span><div><b>${esc(c.name)}</b><p>${esc(c.line)}</p><small class="${m >= 5 ? 'g' : m <= -5 ? 'r' : ''}">${m >= 5 ? 'généreux·se' : m <= -5 ? 'radin·e' : 'neutre'} en ce moment</small></div></div>`; }).join('')}</div>`;
}
function refreshOffers() {
  if (view !== 'sell' || MK.tab !== 'col') return;
  const before = (G.creq || []).map((r) => r.id).join();
  tickRequests();
  if ((G.creq || []).map((r) => r.id).join() !== before) return renderMarket();
  const t = now();
  document.querySelectorAll('#v-sell .req').forEach((el, i) => { const r = G.creq[i]; if (!r) return; const p = reqPrice(r, t), f = G.fish.find((x) => x.id === r.fish), base = fishValue(f), pct = Math.round((p / base - 1) * 100), prev = reqPrice(r, t - 60e3);
    el.querySelector('.rq-price b').innerHTML = `${fmt(p)} o <i>${p > prev ? '▲' : p < prev ? '▼' : ''}</i>`; el.querySelector('.vmark').style.left = clamp(p / base / 2, 0.02, 0.98) * 100 + '%';
    el.querySelector('[data-rend]').textContent = left(r.until - t); el.querySelector('[data-ryes]').textContent = `Accepter · ${fmt(p)} o`; });
}
setInterval(() => { if (G) tickRequests(); }, 20e3);
setTimeout(() => { if (G) tickRequests(); }, 4000);

// ---------------------------------------------------------------- auctions
function left(ms) { return leftTxt(ms); }
const leftTxt = (ms) => { if (ms <= 0) return 'terminée'; const m = Math.ceil(ms / 60e3); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const nextBid = (a) => (a.bid ? a.bid.amount + Math.max(1, Math.ceil(a.bid.amount * 0.05)) : a.min);
function aucHTML() {
  if (!logged()) return `<p class="sub">Les enchères se font entre joueurs : connecte-toi pour vendre ou enchérir.</p><button class="btn pink" data-auth="signup">Créer un compte</button>`;
  const L = MK.auctions, me = NET.me.id, wins = NET.gifts.filter((g) => g.auction);
  return `<div class="row between"><p class="sub">Mets un poisson en vente : les autres joueurs enchérissent, le plus offrant l’emporte à la fin du temps. Si personne n’enchérit, il te revient.</p><button class="btn pink" id="auc-new">Mettre un poisson aux enchères</button></div>
    ${wins.length ? `<h2>À récupérer</h2><div class="grid">${wins.map((g) => g.type === 'octets' ? '' : `<div class="item"><canvas data-gift="${g.id}"></canvas><div class="name">${esc(fname(g.fish))}</div><div class="meta">${esc(g.msg || '')}</div><button class="btn green" data-claim="${g.id}">Récupérer</button></div>`).join('')}</div>` : ''}
    <h2>En cours${L ? ` · ${L.length}` : ''}</h2>
    ${!L ? '<p class="sub">Chargement…</p>' : !L.length ? '<p class="sub">Aucune enchère en cours. Lance la première !</p>' : `<div class="aucgrid">${L.map((a) => { const sp = SPECIES_BY_ID[a.fish.sp], R = RARITIES[sp?.r || 'C'], base = sp ? Math.round(fishValue(a.fish)) : 0, cur = a.bid ? a.bid.amount : a.min, pct = base ? Math.round((cur / base - 1) * 100) : 0, mine = a.seller === me, lead = a.bid && a.bid.by === me; return `
      <div class="auc ${mine ? 'mine' : ''} ${lead ? 'lead' : ''}"><canvas data-auc="${a.id}"></canvas>
        <div class="name">${esc(fname(a.fish))}</div><div class="meta">${esc(sp?.name || '?')} · <span style="color:${R.color}">${R.name}</span></div>
        <div class="meta">vendu par <a href="#" data-prof="${esc(a.seller)}">${esc(a.sellerName)}</a> · fin dans <b data-end="${a.end}">${left(a.end - now())}</b></div>
        <div class="bidline"><span>${a.bid ? `offre de <b>${esc(a.bid.name)}</b>` : 'mise de départ'}</span><b class="price">${fmt(cur)} o</b></div>
        <div class="meta">prix de base ~${fmt(base)} o · <span class="${pct <= 0 ? 'g' : 'r'}">${pct > 0 ? '+' : ''}${pct} %</span> · ${a.bids || 0} enchère${(a.bids || 0) > 1 ? 's' : ''}</div>
        ${mine ? '<span class="tag">ta vente</span>' : lead ? '<span class="tag ok">tu mènes</span>' : `<form class="bidf" data-bid="${a.id}"><input type="number" min="${nextBid(a)}" value="${nextBid(a)}" step="1" aria-label="Montant"><button class="btn green small">Enchérir</button></form>`}
      </div>`; }).join('')}</div>`}`;
}
async function loadAuctions() { try { MK.auctions = (await api('auctions')).list; } catch { MK.auctions = []; } if (view === 'sell' && MK.tab === 'auc') renderMarket(); }
function auctionNew() {
  if (!G.fish.length) return openModal('<h3>Aucun poisson</h3><p>Fais d’abord éclore un œuf !</p><div class="acts"><button class="btn" id="m-x">OK</button></div>'), ($('#m-x').onclick = closeModal);
  let pick = null, hours = 6;
  openModal(`<h3>Mettre aux enchères</h3><p>Le poisson quitte ton aquarium pendant la vente.</p>
    <div class="pickfish">${G.fish.map((f) => `<button data-af="${f.id}"><canvas data-paint="${f.id}"></canvas><b>${esc(fname(f))}</b><small>${esc(spName(f))}</small><small>base ~${fmt(Math.round(fishValue(f)))} o</small></button>`).join('')}</div>
    <div class="form"><label>Mise de départ (octets)<input type="number" id="a-min" min="1" step="1" placeholder="choisis un poisson"></label></div>
    <p><b>Durée</b></p><div class="skinpick">${[1, 6, 24].map((h) => `<button data-ah="${h}" class="${h === hours ? 'on' : ''}">${h} h</button>`).join('')}</div>
    <p class="err" id="a-err"></p>
    <div class="acts"><button class="btn" id="m-x">Annuler</button><button class="btn pink" id="a-go" disabled>Lancer l’enchère</button></div>`);
  paintAll('#modal-box', (id) => G.fish.find((f) => f.id === id));
  $('#m-x').onclick = closeModal;
  $('#modal-box').onclick = (ev) => {
    const b = ev.target.closest('[data-af]'); if (b) { pick = b.dataset.af; document.querySelectorAll('[data-af]').forEach((x) => x.classList.toggle('on', x === b)); const f = G.fish.find((x) => x.id === pick); $('#a-min').value = Math.max(1, Math.round(fishValue(f) * 0.8)); $('#a-go').disabled = false; }
    const h = ev.target.closest('[data-ah]'); if (h) { hours = +h.dataset.ah; document.querySelectorAll('[data-ah]').forEach((x) => x.classList.toggle('on', x === h)); }
  };
  $('#a-go').onclick = async () => {
    const f = G.fish.find((x) => x.id === pick); if (!f) return;
    $('#a-go').disabled = true;
    try {
      await api('auction/create', 'POST', { fish: { ...fishLite(f), fed: f.fed || 0 }, min: +$('#a-min').value, hours });
      G.fish = G.fish.filter((x) => x !== f); live.delete(f.id);
      if (G.showcase) G.showcase = G.showcase.filter((x) => x !== f.id);
      const w = G.wall.find((x) => x.id === f.id); if (w) w.status = 'mis·e aux enchères';
      save(); hud(); upload(true); closeModal(); log(`${f.name} est aux enchères pendant ${hours} h`); sfx?.('coin'); loadAuctions();
    } catch (e) { $('#a-err').textContent = e.message; $('#a-go').disabled = false; }
  };
}
async function placeBid(id, amount) {
  if (G.octets < amount) return log(`Il te faut ${fmt(amount)} octets`);
  G.octets -= amount; save(); hud(); // held until someone bids more (then they come back) or the auction ends
  try { await api('auction/bid', 'POST', { id, amount }); log(`Enchère placée : ${fmt(amount)} octets`); upload(true); }
  catch (e) { G.octets += amount; save(); hud(); log(e.message); }
  loadAuctions();
}

// ---------------------------------------------------------------- the rarest fish of all players
function topHTML() {
  const T = MK.rarest;
  if (!T) return '<p class="sub">Chargement…</p>';
  if (!T.list.length) return '<p class="sub">Personne n’a encore de poisson. Reviens bientôt !</p>';
  const card = (x, i) => { const f = x.fish, sp = SPECIES_BY_ID[f.sp], R = RARITIES[sp?.r || 'C'], mu = f.mut && MUTATIONS[f.mut]; return `
    <div class="rare ${i < 3 ? 'podium p' + (i + 1) : ''}"><span class="rank">${i + 1}</span><canvas data-top="${i}"></canvas>
      <div><div class="name">${esc(fname(f))}</div><div class="meta">${esc(sp?.name || '?')}${sp?.src ? ` · ${esc(sp.src)}` : ''}</div>
      <div class="row"><span class="tag" style="color:${R.color}">${R.name}</span>${mu ? `<span class="tag" style="color:${mu.color}">${mu.name}</span>` : ''}${f.alt ? '<span class="tag">variante</span>' : ''}</div>
      <div class="meta">à <a href="#" data-prof="${esc(x.ownerId)}">${esc(x.owner)}</a>${x.login42 ? ` <span class="b42">42 · ${esc(x.login42)}</span>` : ''} · ~${fmt(x.score)} o</div></div></div>`; };
  return `<p class="sub">Les poissons les plus précieux de tou·tes les joueur·euses (${T.players} comptes). Mis à jour toutes les 2 minutes.</p>
    <div class="podiums">${T.list.slice(0, 3).map(card).join('')}</div>
    <div class="rarelist">${T.list.slice(3).map((x, i) => card(x, i + 3)).join('')}</div>`;
}
async function loadRarest() { try { MK.rarest = await api('rarest'); } catch { MK.rarest = { list: [], players: 0 }; } if (view === 'sell' && MK.tab === 'top') renderMarket(); }

// ---------------------------------------------------------------- page
function renderMarket() {
  const el = $('#v-sell');
  if (MK.tab === 'col') tickRequests();
  el.innerHTML = `<div><h2>Marché</h2>
    <div class="pills">${MK_TABS.map(([k, n]) => `<button class="pill ${k === MK.tab ? 'on' : ''}" data-mk="${k}">${n}</button>`).join('')}</div>
    ${MK.tab === 'col' ? colHTML() : MK.tab === 'auc' ? aucHTML() : topHTML()}</div>`;
  if (MK.tab === 'col') paintAll('#v-sell', (id) => G.fish.find((f) => f.id === id));
  requestAnimationFrame(() => {
    (MK.auctions || []).forEach((a) => { const cv = el.querySelector(`[data-auc="${a.id}"]`); if (cv && SPECIES_BY_ID[a.fish.sp]) paintFish(cv, a.fish); });
    el.querySelectorAll('[data-top]').forEach((cv) => { const x = MK.rarest?.list[+cv.dataset.top]; if (x && SPECIES_BY_ID[x.fish.sp]) paintFish(cv, x.fish); });
    el.querySelectorAll('[data-gift]').forEach((cv) => { const g = NET.gifts.find((x) => x.id === cv.dataset.gift); if (g && g.fish) paintFish(cv, g.fish); });
  });
  if (MK.tab === 'auc' && !MK.auctions && logged()) loadAuctions();
  if (MK.tab === 'top' && !MK.rarest) loadRarest();
  clearInterval(MK.timer);
  MK.timer = setInterval(() => {
    if (view !== 'sell') return clearInterval(MK.timer);
    if (MK.tab === 'col') refreshOffers();
    else if (MK.tab === 'auc') el.querySelectorAll('[data-end]').forEach((b) => (b.textContent = left(+b.dataset.end - now())));
  }, 3000);
}
$('#v-sell').onclick = (ev) => {
  const t = ev.target.closest('button, a'); if (!t) return;
  const d = t.dataset;
  if (d.mk) { MK.tab = d.mk; if (d.mk === 'auc') MK.auctions = null; if (d.mk === 'top') MK.rarest = null; return renderMarket(); }
  if (d.auth) return authBox(d.auth);
  if (d.prof) { ev.preventDefault(); return openProfile(d.prof); }
  if (d.claim) return claimGift(d.claim).then(() => renderMarket());
  if (t.id === 'auc-new') return auctionNew();
  if (d.rno) { G.creq = G.creq.filter((r) => r.id !== d.rno); save(); return renderMarket(); }
  if (d.ryes) {
    const r = G.creq.find((x) => x.id === d.ryes); if (!r) return;
    const f = G.fish.find((x) => x.id === r.fish), c = COLLECTORS.find((x) => x.id === r.c), p = reqPrice(r, now()); if (!f || !c || !p) return;
    G.creq = G.creq.filter((x) => x !== r && x.fish !== f.id);
    G.fish = G.fish.filter((x) => x !== f); live.delete(f.id); releaseSpecies(f);
    G.octets += p; G.sold++; G.earned += p;
    const w = G.wall.find((x) => x.id === f.id); if (w) w.status = `vendu·e à ${c.name}`;
    log(`${f.name} vendu·e à ${c.name} : +${fmt(p)} o`); sfx?.('sell');
    if (selected === f.id) { selected = null; $('#card').hidden = true; }
    save(); hud(); renderMarket();
  }
};
$('#v-sell').addEventListener('submit', (ev) => {
  const f = ev.target.closest('[data-bid]'); if (!f) return; ev.preventDefault();
  placeBid(f.dataset.bid, Math.round(+f.querySelector('input').value || 0));
});
