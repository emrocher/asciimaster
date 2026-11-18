'use strict';
// ============ first visit, right after sign up: your room, your first tank, a free egg, referral ============
const START_OCTETS = 750;
const ONB_ROOM = { scene: ['chambre', 'matrix'], tTheme: ['vert', 'ambre', 'cyan', 'rose'], tWin: ['mac', 'tmux', 'retro'], wall: ['violet', 'rose', 'menthe', 'peche', 'etoile'], window: ['nuit', 'jour', 'coucher', 'pluie'], floor: ['parquet', 'clair', 'moquette', 'beton'], furniture: ['bois', 'blanc', 'noir'] };
const ONB_STEPS = [['room', 'Ta chambre'], ['tank', 'Ton aquarium'], ['egg', 'Ton cadeau'], ['ref', 'Parrainage']];
let ONB = null;

function startOnboard() {
  ONB = { step: 'room', room: { ...ROOM_DEFAULT }, tank: null, egg: welcomeEgg(), refEgg: null, refFrom: null };
  showOnboard();
}
// the free egg: usually a simple one, sometimes a nice surprise
function welcomeEgg() {
  const r = Math.random(), tier = r < 0.55 ? 'e1' : r < 0.85 ? 'e2' : r < 0.97 ? 'e3' : 'e4';
  const T = EGG_TIERS.find((e) => e.id === tier);
  return { id: uid(), tier, hue: Math.floor(rnd(0, 360)), pat: pick(['spots', 'stripes', 'plain', 'dots']), name: `Œuf ${T.name} de bienvenue` };
}

function showOnboard() {
  document.querySelector('.start')?.remove();
  const el = document.createElement('div'); el.className = 'start onb';
  const i = ONB_STEPS.findIndex(([k]) => k === ONB.step);
  const steps = `<ol class="steps">${ONB_STEPS.map(([k, n], j) => `<li class="${j < i ? 'done' : j === i ? 'on' : ''}"><span>${j + 1}</span>${n}</li>`).join('')}</ol>`;
  el.innerHTML = `<div>${steps}<div id="onb-body"></div></div>`;
  document.body.append(el);
  ({ room: onbRoom, tank: onbTank, egg: onbEgg, ref: onbRef })[ONB.step](el.querySelector('#onb-body'));
}
function onbGo(k) { ONB.step = k; showOnboard(); }

// 1. the room: a few free looks to start with (more in the room page later)
function onbRoom(box) {
  ROOM_PREVIEW = ONB.room;
  box.innerHTML = `<h1>Installe ta chambre</h1>
    <p class="sub">Salut ${esc(NET.me ? NET.me.name : '')} ! Choisis le style de ta chambre. Tu pourras tout changer plus tard (et débloquer d’autres styles).</p>
    <div class="onb-room"><canvas id="onb-prev"></canvas>
      <div class="onb-opts">${Object.entries(ONB_ROOM).filter(([cat]) => cat === 'scene' || (ROOM_OPTS[cat].for || 'chambre') === (ONB.room.scene === 'matrix' ? 'matrix' : 'chambre')).map(([cat, ids]) => `
        <div><b>${ROOM_OPTS[cat].label}</b><div class="sws">${ids.map((id) => `<button class="sw ${ONB.room[cat] === id ? 'on' : ''}" data-cat="${cat}" data-id="${id}" title="${esc(ROOM_OPTS[cat].opts[id].name)}" style="background:${ROOM_OPTS[cat].opts[id].sw}"></button>`).join('')}</div>
        <small>${esc(ROOM_OPTS[cat].opts[ONB.room[cat]].name)}</small></div>`).join('')}</div></div>
    <div class="onb-acts"><button class="btn pink" id="onb-next">Continuer</button></div>`;
  box.onclick = (ev) => {
    const b = ev.target.closest('[data-cat]');
    if (b) { ONB.room[b.dataset.cat] = b.dataset.id; const y = document.querySelector('.start').scrollTop; onbRoom(box); document.querySelector('.start').scrollTop = y; }
    if (ev.target.id === 'onb-next') onbGo('tank');
  };
  const cv = $('#onb-prev'), loop = (ts) => { if (!cv.isConnected) return; if (ONB.room.scene === 'matrix') { const F = fitCanvas(cv); if (F) drawServerPreview(F.c, F.w, F.h, ts / 1000); } else drawRoomPreview(cv, ts / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function drawRoomPreview(cv, t) {
  const F = fitCanvas(cv); if (!F) return; const { c, w, h } = F, floorY = h * 0.74;
  drawWallStyle(c, w, floorY, t);
  const wn = { x: w * 0.08, y: h * 0.16, w: w * 0.28, h: h * 0.4 };
  drawWindowView(c, wn, t);
  c.strokeStyle = '#d8c3a5'; c.lineWidth = 5; c.strokeRect(wn.x, wn.y, wn.w, wn.h);
  c.lineWidth = 3; c.beginPath(); c.moveTo(wn.x + wn.w / 2, wn.y); c.lineTo(wn.x + wn.w / 2, wn.y + wn.h); c.moveTo(wn.x, wn.y + wn.h / 2); c.lineTo(wn.x + wn.w, wn.y + wn.h / 2); c.stroke();
  for (let i = 0; i < 24; i++) { const x = (i + 0.5) * w / 24, y = h * 0.06 + Math.sin(i * 0.8) * 5, hue = lightHue(i, t); if (hue == null) break; c.fillStyle = `hsla(${hue} 90% 65% / ${0.6 + 0.4 * Math.sin(t * 2 + i)})`; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
  drawFloorStyle(c, w, h, floorY);
  const FC = roomOpt('furniture').c, dx = w * 0.46, dw = w * 0.46, dy = floorY - h * 0.22;
  c.fillStyle = FC[0]; c.fillRect(dx, dy, dw, h * 0.22); c.fillStyle = FC[2]; c.fillRect(dx - 6, dy - 8, dw + 12, 10);
  c.fillStyle = FC[3]; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(dx + dw * (k + 0.5) / 3, dy + h * 0.11, 3, 0, 7); c.fill(); }
  c.setLineDash([6, 5]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.strokeRect(dx + dw * 0.3, dy - 8 - h * 0.18, dw * 0.4, h * 0.17); c.setLineDash([]);
  c.fillStyle = 'rgba(255,255,255,.5)'; c.font = `600 ${Math.max(10, h * 0.035)}px ${UI}`; c.textAlign = 'center'; c.fillText('ton aquarium ici', dx + dw * 0.5, dy - 8 - h * 0.08); c.textAlign = 'left';
}

// 2. buy the first tank with the starting octets
function onbTank(box) {
  ROOM_PREVIEW = null;
  box.innerHTML = `<h1>Achète ton premier aquarium</h1>
    <p class="sub">Tu commences avec <b class="gold">${fmt(START_OCTETS)} octets</b>. Ce qui te reste après l’achat te servira pour la nourriture, les œufs et la déco.</p>
    <div class="grid">${Object.entries(TANKS).map(([k, T]) => { const P = TANK_INFO[k].price, ok = P <= START_OCTETS; return `
      <div class="item ${ok ? '' : 'locked'}"><canvas class="tankprev" data-tankprev="${k}"></canvas>
      <div class="name">${esc(T.name)}</div><div class="meta">${esc(T.desc)} · ${T.cap} places</div>
      ${ok ? `<button class="btn pink" data-buy="${k}">Acheter · ${fmt(P)} o</button><div class="meta">Il te restera ${fmt(START_OCTETS - P)} octets</div>` : `<button class="btn" disabled>${fmt(P)} o · plus tard</button>`}</div>`; }).join('')}</div>
    <div class="onb-acts"><button class="btn" id="onb-back">← Retour</button></div>`;
  requestAnimationFrame(() => box.querySelectorAll('[data-tankprev]').forEach((c) => paintTankPreview(c, c.dataset.tankprev)));
  box.onclick = (ev) => {
    if (ev.target.id === 'onb-back') return onbGo('room');
    const b = ev.target.closest('[data-buy]'); if (b) { ONB.tank = b.dataset.buy; onbGo('egg'); }
  };
}

// 3. the welcome egg, revealed
function onbEgg(box) {
  const E = ONB.egg, T = EGG_TIERS.find((x) => x.id === E.tier), rare = E.tier !== 'e1';
  const odds = Object.entries(T.drop).map(([r, p]) => `${RARITIES[r].name} ${p} %`).join(' · ');
  box.innerHTML = `<h1>Un cadeau pour toi</h1>
    <p class="sub">Pour fêter ton arrivée, voici un œuf tiré au hasard${rare ? ' … et tu as de la chance !' : '.'}</p>
    <div class="onb-egg"><canvas id="onb-eggcv"></canvas><div><b>${esc(E.name)}</b><small>${odds}</small><small>Pose-le dans ton aquarium pour qu’il éclose.</small></div></div>
    <div class="onb-acts"><button class="btn pink" id="onb-next">Super, suivant</button></div>`;
  const cv = $('#onb-eggcv'), t0 = performance.now(), loop = (ts) => {
    if (!cv.isConnected) return; const F = fitCanvas(cv); if (!F) return;
    const k = (ts - t0) / 1000, wob = k < 1.2 ? Math.sin(k * 22) * (1.2 - k) * 0.6 : 0;
    F.c.clearRect(0, 0, F.w, F.h); F.c.save(); F.c.translate(F.w / 2, F.h * 0.9); F.c.rotate(wob * 0.25); F.c.translate(-F.w / 2, -F.h * 0.9);
    drawEgg(F.c, F.w / 2, F.h / 2, F.h * 0.8, E, 0, k); F.c.restore(); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  box.onclick = (ev) => { if (ev.target.id === 'onb-next') onbGo('ref'); };
}

// 4. referral: enter a friend's code (both get an egg) or skip
function onbRef(box) {
  const pre = pendingInvite || '';
  box.innerHTML = `<h1>Un pote t’a invité·e ?</h1>
    <p class="sub">Entre son code de parrainage (son pseudo) : <b>vous gagnez chacun·e un œuf</b> et vous devenez ami·es.</p>
    ${ONB.refFrom ? `<p class="note">Code de ${esc(ONB.refFrom)} validé ! Un œuf de parrainage t’attend.</p>` : `
    <form class="row onb-ref" id="onb-ref"><input type="text" id="onb-code" value="${esc(pre)}" placeholder="ex : mimi" autocapitalize="off" spellcheck="false"><button class="btn pink">Valider</button></form>
    <p class="err" id="onb-err"></p>`}
    <div class="refbox small"><div><h3>Et toi, parraine tes potes</h3><p class="sub">Ton code : <span class="code">${esc(NET.me.id.toUpperCase())}</span> · tu le retrouves dans l’onglet Ami·es.</p></div></div>
    <div class="onb-acts">${ONB.refFrom ? '' : '<button class="btn" id="onb-skip">Passer</button>'}<button class="btn pink" id="onb-done" ${ONB.refFrom ? '' : 'hidden'}>Entrer dans ma chambre</button></div>`;
  const f = $('#onb-ref');
  if (f) f.onsubmit = (ev) => {
    ev.preventDefault(); const btn = f.querySelector('button'); btn.disabled = true;
    useRefCode($('#onb-code').value, (msg, r) => {
      if (!r) { $('#onb-err').textContent = msg; btn.disabled = false; return; }
      ONB.refFrom = r.from; ONB.refEgg = r.egg; pendingInvite = null; onbRef(box);
    });
  };
  box.onclick = (ev) => { if (ev.target.id === 'onb-skip' || ev.target.id === 'onb-done') finishOnboard(); };
}

function finishOnboard() {
  const k = ONB.tank || 'bocal';
  G = freshSave(k);
  G.octets = START_OCTETS - TANK_INFO[k].price;
  G.room = { ...ROOM_DEFAULT, ...ONB.room };
  G.owned = Object.entries(ONB.room).filter(([cat, id]) => ROOM_OPTS[cat].opts[id].price).map(([cat, id]) => cat + ':' + id);
  G.inv = [{ ...ONB.egg, id: uid() }];
  if (ONB.refEgg) G.inv.push({ id: uid(), tier: ONB.refEgg.tier, hue: ONB.refEgg.hue, pat: ONB.refEgg.pat, name: ONB.refEgg.name });
  ROOM_PREVIEW = null; ONB = null;
  save(); enterGame('room'); upload(true);
  log(`Bienvenue dans ta chambre, ${NET.me.name} !`);
  log('Touche ton aquarium, puis « Œufs » pour poser ton œuf');
  if (pendingInvite) { const p = pendingInvite; pendingInvite = null; setTimeout(() => openProfile(p), 600); }
}
