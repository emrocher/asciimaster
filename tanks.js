'use strict';
// ============ adding a tank (with a style you own), moving fish between tanks ============

// "+ nouvel aquarium" in the bedroom / "+ nouveau" on the terminal desk
function addTankModal() {
  const term = roomNow().scene === 'matrix';
  const hidden = term ? G.tanks.filter((T) => termState().win[T.id]?.min) : [];
  const full = G.tanks.length >= MAX_TANKS;
  let skin = G.skins.includes(G.lastSkin) ? G.lastSkin : 'classique';
  openModal(`<h3>Ajouter un aquarium</h3>
    ${hidden.length ? `<p><b>Réduits dans la barre du bas</b> · touche pour les remettre sur le bureau</p>
      <div class="pickfish">${hidden.map((T) => `<button data-unhide="${T.id}"><canvas data-htp="${T.id}"></canvas><b>${esc(tankName(T))}</b><small>${fishIn(T).length} poisson${fishIn(T).length > 1 ? 's' : ''}</small></button>`).join('')}</div>` : ''}
    ${full ? `<p>Tu as déjà ${MAX_TANKS} aquariums, c’est le maximum.</p>` : `
      <p><b>Style</b> · parmi ceux que tu as achetés</p>
      <div class="skinpick">${G.skins.filter((k) => TANK_SKINS[k]).map((k) => `<button class="${k === skin ? 'on' : ''}" data-askin="${k}">${esc(TANK_SKINS[k].name)}</button>`).join('')}</div>
      <p><b>Aquarium</b> · tu as ${fmt(G.octets)} octets</p>
      <div class="pickfish">${Object.keys(TANKS).map((k) => `<button data-atype="${k}" ${G.octets < TANK_INFO[k].price ? 'disabled' : ''}><canvas data-atp="${k}"></canvas><b>${esc(TANKS[k].name)}</b><small>${TANKS[k].cap} places · ${fmt(TANK_INFO[k].price)} o</small></button>`).join('')}</div>
      <p class="sub">D’autres styles s’achètent dans l’Animalerie.</p>`}
    <div class="acts"><button class="btn" id="m-shop">Animalerie</button><button class="btn pink" id="m-x">Fermer</button></div>`);
  const paint = () => {
    document.querySelectorAll('#modal-box [data-atp]').forEach((cv) => paintTankPreview(cv, cv.dataset.atp, skin));
    document.querySelectorAll('#modal-box [data-htp]').forEach((cv) => { const T = tankById(cv.dataset.htp); if (T) paintTankPreview(cv, T.type, T.skin || 'classique'); });
  };
  requestAnimationFrame(paint);
  $('#m-x').onclick = closeModal;
  $('#m-shop').onclick = () => { closeModal(); go('shop'); setTimeout(() => document.getElementById('shop-tanks')?.scrollIntoView({ behavior: 'smooth' }), 60); };
  $('#modal-box').onclick = (ev) => {
    const sk = ev.target.closest('[data-askin]');
    if (sk) { skin = sk.dataset.askin; document.querySelectorAll('#modal-box [data-askin]').forEach((b) => b.classList.toggle('on', b === sk)); paint(); return; }
    const un = ev.target.closest('[data-unhide]');
    if (un) { const S = termState(); delete S.win[un.dataset.unhide].min; termFront(S, un.dataset.unhide); save(); closeModal(); return; }
    const ty = ev.target.closest('[data-atype]');
    if (ty && !ty.disabled) {
      const k = ty.dataset.atype; if (G.octets < TANK_INFO[k].price || G.tanks.length >= MAX_TANKS) return;
      G.octets -= TANK_INFO[k].price; const T = newTank(k); T.skin = skin; G.tanks.push(T); G.cur = T.id; G.lastSkin = skin;
      log(`Nouvel aquarium : ${tankName(T)} en style ${TANK_SKINS[skin].name} !`);
      save(); hud(); closeModal(); if (typeof upload === 'function') upload(true);
    }
  };
}

// move fish from the tank you are looking at to another one
function moveFishModal() {
  const from = cur(), list = fishIn(from), others = G.tanks.filter((T) => T.id !== from.id);
  if (!others.length) return openModal(`<h3>Déménager des poissons</h3><p>Il te faut un deuxième aquarium pour ça.</p><div class="acts"><button class="btn" id="m-add">Ajouter un aquarium</button><button class="btn pink" id="m-x">OK</button></div>`), ($('#m-x').onclick = closeModal), ($('#m-add').onclick = () => { closeModal(); addTankModal(); });
  if (!list.length) return openModal(`<h3>Déménager des poissons</h3><p>Pas de poisson dans ${esc(tankName(from))}.</p><div class="acts"><button class="btn pink" id="m-x">OK</button></div>`), ($('#m-x').onclick = closeModal);
  const pick = new Set();
  let dest = (others.find((T) => used(T) < T.cap) || others[0]).id;
  const draw = () => {
    const D = tankById(dest), room = D.cap - used(D);
    openModal(`<h3>Déménager depuis ${esc(tankName(from))}</h3>
      <p><b>1.</b> Choisis les poissons</p>
      <div class="pickfish">${list.map((f) => `<button data-mf="${f.id}" class="${pick.has(f.id) ? 'on' : ''}"><canvas data-paint="${f.id}"></canvas><b>${esc(fname(f))}</b><small>${esc(spName(f))}</small></button>`).join('')}</div>
      <p><b>2.</b> Vers quel aquarium ?</p>
      <div class="skinpick">${others.map((T) => `<button data-md="${T.id}" class="${T.id === dest ? 'on' : ''}" ${used(T) >= T.cap ? 'disabled' : ''}>${esc(tankName(T))} · ${used(T)}/${T.cap}</button>`).join('')}</div>
      <p class="err">${pick.size > room ? `Il reste seulement ${room} place${room > 1 ? 's' : ''} dans ${esc(tankName(D))}.` : ''}</p>
      <div class="acts"><button class="btn" id="m-x">Annuler</button><button class="btn pink" id="m-go" ${!pick.size || pick.size > room ? 'disabled' : ''}>Déménager ${pick.size || ''}</button></div>`);
    paintAll('#modal-box', (id) => G.fish.find((f) => f.id === id));
    $('#m-x').onclick = closeModal;
    $('#m-go').onclick = () => {
      const T = tankById(dest); if (!T || pick.size > T.cap - used(T)) return;
      const moved = G.fish.filter((f) => pick.has(f.id));
      moved.forEach((f) => { f.tank = T.id; live.delete(f.id); });
      log(moved.length === 1 ? `${moved[0].name} déménage dans ${tankName(T)}` : `${moved.length} poissons déménagent dans ${tankName(T)}`);
      save(); hud(); closeModal(); G.cur = T.id; go('aqua');
    };
    $('#modal-box').onclick = (ev) => {
      const f = ev.target.closest('[data-mf]'); if (f) { pick.has(f.dataset.mf) ? pick.delete(f.dataset.mf) : pick.add(f.dataset.mf); draw(); return; }
      const d = ev.target.closest('[data-md]'); if (d && !d.disabled) { dest = d.dataset.md; draw(); }
    };
  };
  draw();
}

// one of your tanks, alive, on a small canvas (profile page)
function drawTankSnap(cv, T, t) {
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#05060c'; c.fillRect(0, 0, w, h);
  const a = TANK_INFO[T.type].aspect, tw = Math.min(w - 12, (h - 12) * a), th = tw / a, tx = (w - tw) / 2, ty = (h - th) / 2, k = tw / WW;
  c.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
  drawTankWorld(c, T, t, { k, fs: 3.4 / k, mini: true });
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
}
