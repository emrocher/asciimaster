'use strict';
// ============ the collection journal: a photo album, one chapter per rarity, a slot for every species ============
const BOOK = { page: 0, anim: '' };
const bookDesk = () => innerWidth >= 760;
const BOOK_ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const photosOf = (sp) => G.wall.filter((p) => p.sp === sp).sort((a, b) => b.date - a.date);

function bookPages() {
  const per = bookDesk() ? 6 : 4, pages = [{ kind: 'toc' }];
  const shot = new Set(G.wall.map((p) => p.sp));
  RARITY_ORDER.forEach((r, ci) => { // only the species you photographed: there are thousands of them
    const list = SPECIES.filter((s) => s.r === r && shot.has(s.id)), parts = Math.max(1, Math.ceil(list.length / per));
    for (let i = 0; i < parts; i++) pages.push({ kind: 'sp', r, ci, list: list.slice(i * per, i * per + per), part: i + 1, parts });
  });
  return pages;
}
function bookChapterStart(pages, r) { return pages.findIndex((p) => p.kind === 'sp' && p.r === r); }

function bookToc(pages) {
  const shot = new Set(G.wall.map((p) => p.sp)), who = typeof NET !== 'undefined' && NET.me ? NET.me.name : '';
  return `<div class="bpage toc">
    <p class="hand big">Journal de collection</p>
    ${who ? `<p class="hand">de ${esc(who)}</p>` : ''}
    <div class="stamp">${shot.size}<small>/ ${SPECIES.length}</small></div>
    <p class="tsub">espèces prises en photo</p>
    <ol class="chapters">${RARITY_ORDER.map((r, i) => { const all = SPECIES.filter((s) => s.r === r), got = all.filter((s) => shot.has(s.id)).length; return `
      <li><button data-bgo="${bookChapterStart(pages, r)}"><span class="num">${BOOK_ROMAN[i]}</span><span class="cname" style="--rc:${RARITIES[r].color}">${RARITIES[r].name}</span><span class="dots"></span><span class="cnt">${got}/${all.length}</span></button></li>`; }).join('')}</ol>
    <p class="tnote">Chaque fonction n’existe qu’en un seul poisson dans tout le jeu. Plus elle est connue à 42, plus elle est rare.</p>
  </div>`;
}
function bookPage(P, n) {
  if (!P) return '<div class="bpage blank"></div>';
  if (P.kind === 'toc') return bookToc(bookPages());
  const R = RARITIES[P.r];
  return `<div class="bpage">
    <div class="bhead"><span class="hand">Chapitre ${BOOK_ROMAN[P.ci]} — <b style="color:${R.color}">${R.name}</b></span>${P.parts > 1 ? `<small>${P.part}/${P.parts}</small>` : ''}</div>
    ${P.list.length ? '' : '<p class="hand nothing">Pas encore de photo dans ce chapitre…</p>'}
    <div class="slots">${P.list.map((s, i) => {
      const ph = photosOf(s.id), known = !!G.codex[s.id], tilt = ((hashStr(s.id) % 7) - 3) * 0.8;
      if (ph.length) return `<button class="slot" data-bsp="${s.id}" style="--tilt:${tilt}deg"><span class="tape"></span><canvas data-bp="${s.id}"></canvas><b>${esc(s.name)}</b><small>${esc(s.src || '')}</small>${ph.length > 1 ? `<i class="many">×${ph.length}</i>` : ''}</button>`;
      return `<div class="slot empty"><canvas data-bs="${s.id}" data-known="${known ? 1 : 0}"></canvas><b>${known ? esc(s.name) : '???'}</b><small>${known ? 'à prendre en photo' : esc(s.src || '')}</small></div>`;
    }).join('')}</div>
    <div class="bfoot">${n}</div>
  </div>`;
}
function bookHTML() {
  const pages = bookPages(), desk = bookDesk(), step = desk ? 2 : 1;
  BOOK.page = Math.max(0, Math.min(BOOK.page - (BOOK.page % step), pages.length - 1));
  const p = BOOK.page, last = p + step >= pages.length;
  return `<div class="book ${desk ? 'spread' : 'single'} ${BOOK.anim}" id="book">
      ${bookPage(pages[p], p)}${desk ? bookPage(pages[p + 1], p + 1) : ''}
    </div>
    <div class="bnav">
      <button class="btn small" data-bnav="-1" ${p === 0 ? 'disabled' : ''}>‹ Page précédente</button>
      <span>${desk ? `${p + 1}–${Math.min(p + 2, pages.length)}` : p + 1} / ${pages.length}</span>
      <button class="btn small" data-bnav="1" ${last ? 'disabled' : ''}>Page suivante ›</button>
    </div>`;
}
function paintBook() {
  requestAnimationFrame(() => {
    document.querySelectorAll('#book [data-bp]').forEach((c) => { const p = photosOf(c.dataset.bp)[0]; if (p) paintFish(c, p); });
    document.querySelectorAll('#book [data-bs]').forEach((c) => paintFish(c, { sp: c.dataset.bs, mut: null, jit: 0, seed: 1, size: 1, growth: 1 }, { silhouette: c.dataset.known !== '1', bg: '#e8dcc4', bg2: '#efe5d0' }));
  });
}
function bookGo(page, dir) {
  BOOK.page = page; BOOK.anim = dir > 0 ? 'turn-next' : 'turn-prev';
  const box = $('#journal'); if (!box) return;
  box.innerHTML = bookHTML(); paintBook(); BOOK.anim = '';
}
// every photo of one species, as polaroids
function bookSpecies(id) {
  const s = SPECIES_BY_ID[id], ph = photosOf(id);
  openModal(`<h3>${esc(s.name)}</h3><p class="sub"><span style="color:${RARITIES[s.r].color}">${RARITIES[s.r].name}</span> · ${esc(s.src || '')} · ${ph.length} photo${ph.length > 1 ? 's' : ''}</p>
    <div class="wall mini">${ph.map((p, i) => `<div class="photo" style="--rot:${((i * 37) % 7) - 3}deg"><canvas data-mp="${i}"></canvas><b>${esc(fname(p))}</b><small>${p.alt ? 'variante · ' : ''}${p.mut ? MUTATIONS[p.mut].name + ' · ' : ''}${stage(p.growth)} · ${new Date(p.date).toLocaleDateString('fr-FR')}</small>${p.status ? `<small class="st">${esc(p.status)}</small>` : ''}</div>`).join('')}</div>
    <div class="acts"><button class="btn pink" id="m-x">Fermer</button></div>`);
  $('#m-x').onclick = closeModal;
  requestAnimationFrame(() => document.querySelectorAll('#modal-box [data-mp]').forEach((c) => paintFish(c, ph[+c.dataset.mp])));
}
function bookClick(ev) {
  const nav = ev.target.closest('[data-bnav]'); if (nav) { const d = +nav.dataset.bnav; bookGo(BOOK.page + d * (bookDesk() ? 2 : 1), d); return true; }
  const go2 = ev.target.closest('[data-bgo]'); if (go2) { bookGo(+go2.dataset.bgo, 1); return true; }
  const sp = ev.target.closest('[data-bsp]'); if (sp) { bookSpecies(sp.dataset.bsp); return true; }
  const h = ev.target.closest('[data-jsp]'); if (h) { speciesCard(h.dataset.jsp); return true; }
  return false;
}

// ---------------------------------------------------------------- look up any function: who has it?
function jsearchHTML(q) {
  q = q.trim().toLowerCase(); if (q.length < 2) return '';
  const hits = SPECIES.filter((s) => s.name.toLowerCase().includes(q)).sort((a, b) => (a.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.name.toLowerCase().startsWith(q) ? 0 : 1) || RARITY_ORDER.indexOf(b.r) - RARITY_ORDER.indexOf(a.r) || a.name.length - b.name.length).slice(0, 24);
  if (!hits.length) return '<p class="sub">Aucune fonction ne s’appelle comme ça.</p>';
  return `<div class="jhits">${hits.map((s) => `<button class="jhit" data-jsp="${esc(s.id)}"><canvas data-jc="${esc(s.id)}"></canvas><b>${esc(s.name)}</b><small style="color:${RARITIES[s.r].color}">${RARITIES[s.r].name}</small></button>`).join('')}</div>`;
}
function paintJHits() { requestAnimationFrame(() => document.querySelectorAll('[data-jc]').forEach((c) => paintFish(c, { sp: c.dataset.jc, mut: null, jit: 0, seed: 1, size: 1, growth: 1 }))); }
async function speciesCard(id) {
  const s = SPECIES_BY_ID[id]; if (!s) return;
  const mine = G.fish.find((f) => f.sp === id);
  openModal(`<h3>${esc(s.name)}</h3><p class="sub"><span style="color:${RARITIES[s.r].color}">${RARITIES[s.r].name}</span> · ${esc(s.src || '')}${s.desc ? ' · ' + esc(s.desc) : ''}</p>
    <canvas id="m-fish"></canvas><p id="sc-own" class="sub">${mine ? '<b>Il est à toi !</b>' : 'Je regarde à qui il appartient…'}</p>
    <div class="acts" id="sc-acts"><button class="btn pink" id="m-x">Fermer</button></div>`);
  paintFish($('#m-fish'), mine || { sp: id, mut: null, jit: 0, seed: 1, size: 1, growth: 1 });
  $('#m-x').onclick = closeModal;
  if (mine) return;
  try {
    const r = await api('species/owner?sp=' + encodeURIComponent(id)), box = $('#sc-own'); if (!box) return;
    if (!r.owner) { box.innerHTML = '<b>Libre !</b> Personne ne l’a : il peut naître dans le prochain œuf de n’importe qui (même le tien).'; return; }
    if (typeof NET !== 'undefined' && NET.me && r.owner.id === NET.me.id) { box.innerHTML = '<b>Il est à toi</b> (aux enchères ou en échange en ce moment).'; return; }
    box.innerHTML = `Il appartient à <b>${esc(r.owner.name)}</b>${r.owner.login42 ? ` (42 · ${esc(r.owner.login42)})` : ''}. Tu peux lui proposer un échange, ou attendre qu’il passe aux enchères.`;
    $('#sc-acts').insertAdjacentHTML('afterbegin', `<button class="btn" id="sc-prof">Voir son profil</button><button class="btn green" id="sc-trade">Proposer un échange</button>`);
    $('#sc-prof').onclick = () => { closeModal(); openProfile(r.owner.id); };
    $('#sc-trade').onclick = () => { closeModal(); tradeFor({ id: r.owner.id, name: r.owner.name }, { ...(r.fish || {}), sp: id, name: s.name }); };
    if (r.fish) paintFish($('#m-fish'), r.fish);
  } catch { const box = $('#sc-own'); if (box) box.textContent = 'Impossible de savoir pour l’instant (hors ligne ?).'; }
}
