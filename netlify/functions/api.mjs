// aquarium.ascii — the small server: accounts, cloud save, friends, public profiles, fish gifts.
// Everything is kept in Netlify Blobs (one store, keys by prefix).
import { getStore } from '@netlify/blobs';
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';

export const config = { path: '/api/*' };

const db = () => getStore({ name: 'aquarium', consistency: 'strong' });
const DAY = 864e5, SESSION_DAYS = 120;
const NAME_RE = /^[a-z0-9_-]{3,16}$/, L42_RE = /^[a-z0-9-]{2,20}$/;
const MAX_SAVE = 4_000_000, MAX_FRIENDS = 200, MAX_GIFTS = 50, REF_DAYS = 7;
const refEgg = () => ({ tier: 'e2', hue: Math.floor(Math.random() * 360), pat: 'stripes', name: 'Œuf de parrainage' });

// 42 sign-in (OAuth): the app keys live in Netlify env vars FT_UID / FT_SECRET
// the app id is public anyway (it shows in the 42 sign-in address); only the secret stays in the env
const FT_UID = process.env.FT_UID || 'u-s4t2ud-3af0c0efd79e44e5494abd7122eab4108af39d5afd05ccefd74c60754373aec6';
const ft42On = () => !!(FT_UID && process.env.FT_SECRET);
const ftRedirect = (url) => process.env.FT_REDIRECT || url.origin + '/api/42/callback';
const backTo = (url, frag) => new Response(null, { status: 302, headers: { location: url.origin + '/#' + new URLSearchParams(frag).toString(), 'cache-control': 'no-store' } });
// what a fish is worth (same idea as fishValue in game.js), used to rank the rarest fish
const RVAL = { C: 45, R: 150, E: 450, L: 1300, M: 3800 };
const MUTV = { dore: 3, albinos: 1.5, melan: 1.6, lumi: 2.5, arc: 5, holo: 8, chrome: 3.5, neon: 2.8, fantome: 2.2, pixel: 2, geant: 2, galaxie: 6 };
const worth = (f) => (RVAL[f.r] || 45) * (0.3 + 0.9 * (+f.growth || 0)) * (MUTV[f.mut] || 1) * (f.alt ? 1.4 : 1);
const AUC_HOURS = [1, 6, 24], AUC_MAX = 3, AUC_SNIPE = 2 * 60e3;
const giftKey = (to) => `gifts/${to}/${randomBytes(8).toString('hex')}`;
async function sendGift(s, to, g) { const key = giftKey(to); g.id = key.split('/').pop(); g.at = Date.now(); await s.setJSON(key, g); }
// close the auctions whose time is up: fish to the winner, octets to the seller, or the fish back home
async function settleAuctions(s) {
  const { blobs } = await s.list({ prefix: 'auctions/' }), live = [];
  for (const b of blobs) {
    const a = await s.get(b.key, { type: 'json' }); if (!a) continue;
    if (a.end > Date.now()) { live.push(a); continue; }
    await s.delete(b.key);
    if (a.bid) {
      await sendGift(s, a.bid.by, { from: a.sellerName, auction: true, msg: `Gagné aux enchères pour ${a.bid.amount} octets !`, fish: a.fish });
      await setOwner(s, a.fish.sp, { id: a.bid.by, name: a.bid.name });
      await sendGift(s, a.seller, { type: 'octets', from: a.bid.name, auction: true, amount: a.bid.amount, msg: `${a.fish.name} vendu·e aux enchères à ${a.bid.name}` });
    } else await sendGift(s, a.seller, { from: 'Enchères', auction: true, msg: `Personne n’a enchéri, ${a.fish.name} te revient.`, fish: a.fish });
  }
  return live.sort((x, y) => x.end - y.end);
}
// ------------------------------------------------------------ one fish per species in the whole game
import { POOL } from './pool.mjs';
const SP_R = new Map(POOL.map(([id, r, h]) => [id, { r, h }]));
const RORD = ['C', 'R', 'E', 'L', 'M'];
const spKey = (sp) => 'owners/' + String(sp).replace(/[^A-Za-z0-9_-]/g, '');
async function setOwner(s, sp, u, fid) { if (!SP_R.has(sp)) return; await s.setJSON(spKey(sp), { u: u.id, name: u.name, fid: fid || null, at: Date.now() }); }
async function ownedSet(s) { const { blobs } = await s.list({ prefix: 'owners/' }); return new Set(blobs.map((b) => b.key.slice(7))); }
const hueD = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); };
// a free species of that rarity (the egg colour is a hint); falls back to the closest rarity that still has free ones
function pickFree(taken, r, hue) {
  const order = [r, ...RORD.slice(0, RORD.indexOf(r)).reverse(), ...RORD.slice(RORD.indexOf(r) + 1)];
  for (const rr of order) {
    const pool = POOL.filter(([id, x]) => x === rr && !taken.has(id)); if (!pool.length) continue;
    const w = pool.map(([, , h]) => 1 + 2.5 * (1 - hueD(h, +hue || 0) / 180));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) if ((x -= w[i]) < 0) return pool[i][0];
    return pool[0][0];
  }
  return null;
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (msg, status = 400) => json({ error: msg }, status);
const low = (s) => String(s || '').trim().toLowerCase();
const clip = (s, n) => String(s || '').slice(0, n);

function hashPass(pass, salt = randomBytes(16).toString('hex')) { return { salt, hash: scryptSync(pass, salt, 32).toString('hex') }; }
function checkPass(pass, u) { const h = scryptSync(pass, u.salt, 32); return timingSafeEqual(h, Buffer.from(u.hash, 'hex')); }

async function getUser(s, id) { return id ? s.get('users/' + id, { type: 'json' }) : null; }
async function putUser(s, u) { await s.setJSON('users/' + u.id, u); }

async function auth(s, req) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(tok)) return null;
  const ses = await s.get('sessions/' + tok, { type: 'json' });
  if (!ses || ses.exp < Date.now()) return null;
  const u = await getUser(s, ses.u);
  if (u) u._tok = tok;
  return u;
}
async function newSession(s, u) {
  const tok = randomBytes(24).toString('base64url');
  await s.setJSON('sessions/' + tok, { u: u.id, exp: Date.now() + SESSION_DAYS * DAY });
  return tok;
}

// what anyone can see about a player
function pub(u) {
  return { name: u.name, id: u.id, login42: u.login42 || null, v42: !!u.v42, bio: u.bio || '', since: u.created, seen: u.seen || u.created, profile: u.profile || null, friends: (u.friends || []).length, refs: u.refs || 0, refBy: u.refBy || null };
}
// a small card for lists (search results, friend list)
function card(u) { const p = u.profile || {}; return { name: u.name, id: u.id, login42: u.login42 || null, fish: p.fish || 0, species: p.species || 0, top: (p.showcase || []).slice(0, 3), seen: u.seen || u.created }; }

// keep only safe, small fish data for the showcase
function cleanFish(f) {
  return { sp: clip(f.sp, 40), name: clip(f.name, 24), mut: f.mut ? clip(f.mut, 20) : null, alt: !!f.alt, jit: +f.jit || 0, seed: +f.seed || 1, size: +f.size || 1, growth: Math.min(1, Math.max(0, +f.growth || 0)), r: clip(f.r, 1) };
}
function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  return {
    fish: +p.fish | 0, species: +p.species | 0, total: +p.total | 0, tanks: (p.tanks || []).slice(0, 6).map((t) => ({ type: clip(t.type, 12), skin: clip(t.skin, 16), n: +t.n | 0, cap: +t.cap | 0, name: clip(t.name, 30), fish: (t.fish || []).slice(0, 12).map(cleanFish) })),
    showcase: (p.showcase || []).slice(0, 6).map((f) => ({ ...cleanFish(f), id: f.id ? clip(f.id, 24) : null })), photos: +p.photos | 0, sold: +p.sold | 0, best: p.best ? cleanFish(p.best) : null,
    room: p.room && typeof p.room === 'object' ? Object.fromEntries(Object.entries(p.room).slice(0, 8).map(([k, v]) => [clip(k, 12), clip(v, 16)])) : null,
  };
}

async function linkFriends(s, a, b) {
  for (const [x, y] of [[a, b], [b, a]]) {
    x.friends = [...new Set([...(x.friends || []), y.id])].slice(0, MAX_FRIENDS);
    x.reqIn = (x.reqIn || []).filter((i) => i !== y.id); x.reqOut = (x.reqOut || []).filter((i) => i !== y.id);
  }
  await putUser(s, a); await putUser(s, b);
}

export default async (req) => {
  const s = db();
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const M = req.method;
  let body = {};
  if (M === 'POST' || M === 'PUT') { try { const txt = await req.text(); if (txt.length > MAX_SAVE) return fail('Trop gros', 413); body = txt ? JSON.parse(txt) : {}; } catch { return fail('Requête illisible'); } }

  try {
    // ------------------------------------------------------------ accounts
    if (path === 'signup' && M === 'POST') {
      const id = low(body.name), pass = String(body.pass || '');
      if (!NAME_RE.test(id)) return fail('Pseudo : 3 à 16 caractères, lettres, chiffres, - ou _');
      if (pass.length < 6) return fail('Mot de passe : au moins 6 caractères');
      if (await getUser(s, id)) return fail('Ce pseudo est déjà pris');
      const l42 = ft42On() ? '' : low(body.login42);
      if (l42 && !L42_RE.test(l42)) return fail('Login 42 invalide');
      if (l42 && (await s.get('l42/' + l42))) return fail('Ce login 42 est déjà lié à un autre compte');
      const u = { id, name: clip(String(body.name).trim(), 16), ...hashPass(pass), created: Date.now(), seen: Date.now(), login42: l42 || null, bio: '', friends: [], reqIn: [], reqOut: [], profile: null };
      await putUser(s, u);
      if (l42) await s.set('l42/' + l42, id);
      return json({ token: await newSession(s, u), me: pub(u) });
    }
    if (path === 'login' && M === 'POST') {
      let id = low(body.name);
      if (!(await getUser(s, id))) { const via42 = await s.get('l42/' + id); if (via42) id = via42; }
      const u = await getUser(s, id);
      if (u && !u.hash) return fail('Ce compte se connecte avec 42 (bouton « Continuer avec 42 »). Tu peux ajouter un mot de passe dans ton profil.', 401);
      if (!u || !checkPass(String(body.pass || ''), u)) return fail('Pseudo ou mot de passe incorrect', 401);
      return json({ token: await newSession(s, u), me: pub(u) });
    }

    if (path === 'config' && M === 'GET') return json({ oauth42: ft42On() });
    // ------------------------------------------------------------ 42 sign-in
    if (path === '42/start' && M === 'POST') {
      if (!ft42On()) return fail('La connexion 42 n’est pas encore activée');
      const mode = body.mode === 'link' ? 'link' : 'login';
      let uid = null;
      if (mode === 'link') { const me0 = await auth(s, req); if (!me0) return fail('Connecte-toi d’abord', 401); uid = me0.id; }
      const state = randomBytes(18).toString('base64url');
      await s.setJSON('oauth/' + state, { mode, uid, exp: Date.now() + 10 * 60e3 });
      const q = new URLSearchParams({ client_id: FT_UID, redirect_uri: ftRedirect(url), response_type: 'code', scope: 'public', state });
      return json({ url: 'https://api.intra.42.fr/oauth/authorize?' + q });
    }
    if (path === '42/finish' && M === 'GET') { // step 3: the edge function (callback42.js) already asked 42 who this is
      const q = url.searchParams, l42 = low(q.get('login')), st = q.get('state') || '', ts = +q.get('ts') || 0, sig = q.get('sig') || '';
      const good = createHmac('sha256', process.env.FT_SECRET || '').update(`${l42}.${st}.${ts}`).digest('hex');
      if (!process.env.FT_SECRET || sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good)) || Math.abs(Date.now() - ts) > 5 * 60e3) return backTo(url, { e42: 'Le lien 42 a expiré, réessaie.' });
      const O = /^[A-Za-z0-9_-]{10,}$/.test(st) ? await s.get('oauth/' + st, { type: 'json' }) : null;
      if (O) await s.delete('oauth/' + st);
      if (!O || O.exp < Date.now()) return backTo(url, { e42: 'Le lien 42 a expiré, réessaie.' });
      if (!L42_RE.test(l42)) return backTo(url, { e42: 'Login 42 inattendu.' });
      const ownerId = await s.get('l42/' + l42), owner = ownerId ? await getUser(s, ownerId) : null;
      if (O.mode === 'link') {
        const me1 = await getUser(s, O.uid); if (!me1) return backTo(url, { e42: 'Compte introuvable.' });
        if (owner && owner.id !== me1.id) {
          if (owner.v42) return backTo(url, { e42: `Ce compte 42 est déjà lié au compte ${owner.name}.` });
          owner.login42 = null; await putUser(s, owner); // someone had only typed this login: the real 42 owner wins
        }
        if (me1.login42 && me1.login42 !== l42) await s.delete('l42/' + me1.login42);
        me1.login42 = l42; me1.v42 = true; await putUser(s, me1); await s.set('l42/' + l42, me1.id);
        return backTo(url, { l42 });
      }
      if (owner && owner.v42) { owner.seen = Date.now(); await putUser(s, owner); return backTo(url, { t42: await newSession(s, owner) }); }
      if (owner) { owner.login42 = null; await putUser(s, owner); }
      // first time with 42: a new account named after the 42 login
      let id = l42.slice(0, 16); if (id.length < 3) id = (id + '-42').slice(0, 16);
      for (let k = 0; await getUser(s, id); k++) id = l42.slice(0, 12) + (k ? '-' + Math.floor(Math.random() * 999) : '-42');
      const nu = { id, name: id, salt: null, hash: null, created: Date.now(), seen: Date.now(), login42: l42, v42: true, bio: '', friends: [], reqIn: [], reqOut: [], profile: null };
      await putUser(s, nu); await s.set('l42/' + l42, id);
      return backTo(url, { t42: await newSession(s, nu), new: '1' });
    }

    // search and public profiles work without an account
    if (path === 'search' && M === 'GET') {
      const q = low(url.searchParams.get('q')).replace(/[^a-z0-9_-]/g, '');
      if (q.length < 2) return json({ results: [] });
      const ids = new Set();
      for (const pre of ['users/', 'l42/']) {
        const { blobs } = await s.list({ prefix: pre + q });
        for (const b of blobs.slice(0, 15)) ids.add(pre === 'users/' ? b.key.slice(6) : await s.get(b.key));
      }
      const res = [];
      for (const id of [...ids].slice(0, 15)) { const u = await getUser(s, id); if (u) res.push(card(u)); }
      return json({ results: res });
    }
    if (path === 'rarest' && M === 'GET') {
      const cached = await s.get('cache/rarest', { type: 'json' });
      if (cached && cached.at > Date.now() - 2 * 60e3) return json(cached);
      const { blobs } = await s.list({ prefix: 'users/' }), all = [];
      for (const b of blobs) {
        const u = await s.get(b.key, { type: 'json' }); if (!u || !u.profile) continue;
        const list = (u.profile.tanks || []).flatMap((t) => t.fish || []);
        for (const f of (list.length ? list : u.profile.showcase || [])) all.push({ fish: f, owner: u.name, ownerId: u.id, login42: u.login42 || null, score: Math.round(worth(f)) });
      }
      all.sort((a, b) => b.score - a.score);
      const out = { at: Date.now(), list: all.slice(0, 40), players: blobs.length };
      await s.setJSON('cache/rarest', out);
      return json(out);
    }
    if (path === 'species/owner' && M === 'GET') {
      const sp = url.searchParams.get('sp') || '', o = await s.get(spKey(sp), { type: 'json' });
      if (!o) return json({ owner: null });
      const u = await s.get('users/' + o.u, { type: 'json' });
      const all = (u?.profile?.tanks || []).flatMap((t) => t.fish || []).concat(u?.profile?.showcase || []), f = all.find((x) => x.sp === sp) || null;
      return json({ owner: { id: o.u, name: u?.name || o.name, login42: u?.login42 || null }, fish: f });
    }
    if (path === 'species/count' && M === 'GET') { const t = await ownedSet(s); const by = {}; for (const id of t) { const r = SP_R.get(id)?.r; if (r) by[r] = (by[r] || 0) + 1; } return json({ taken: t.size, total: POOL.length, by }); }
    if (path === 'auctions' && M === 'GET') return json({ list: await settleAuctions(s), now: Date.now() });
    if (path.startsWith('u/') && M === 'GET') {
      const u = await getUser(s, low(path.slice(2)));
      if (!u) return fail('Ce compte n’existe pas', 404);
      return json({ user: pub(u) });
    }

    const me = await auth(s, req);
    if (!me) return fail('Connecte-toi d’abord', 401);

    if (path === 'logout' && M === 'POST') { await s.delete('sessions/' + me._tok); return json({ ok: true }); }

    if (path === 'me' && M === 'GET') {
      await settleAuctions(s).catch(() => {});
      const load = async (ids) => (await Promise.all((ids || []).map((i) => getUser(s, i)))).filter(Boolean).map(card);
      const { blobs } = await s.list({ prefix: 'gifts/' + me.id + '/' });
      const gifts = (await Promise.all(blobs.slice(0, MAX_GIFTS).map((b) => s.get(b.key, { type: 'json' })))).filter(Boolean);
      me.seen = Date.now(); delete me._tok; await putUser(s, me);
      const tb = (await s.list({ prefix: 'trades/' + me.id + '/' })).blobs;
      const trades = (await Promise.all(tb.slice(0, 20).map((b) => s.get(b.key, { type: 'json' })))).filter(Boolean);
      return json({ trades, me: { ...pub(me), hasPass: !!me.hash }, friends: await load(me.friends), reqIn: await load(me.reqIn), reqOut: await load(me.reqOut), gifts });
    }
    if (path === 'me' && M === 'POST') {
      if ('bio' in body) me.bio = clip(String(body.bio).replace(/[\u0000-\u001f]/g, ' '), 140);
      if ('newPass' in body && body.newPass) {
        const np = String(body.newPass);
        if (np.length < 6) return fail('Mot de passe : au moins 6 caractères');
        if (me.hash && !checkPass(String(body.oldPass || ''), me)) return fail('Ancien mot de passe incorrect');
        Object.assign(me, hashPass(np));
      }
      if ('login42' in body && low(body.login42) !== (me.login42 || '')) {
        const l42 = low(body.login42);
        if (ft42On() && l42) return fail('Utilise le bouton « Lier mon compte 42 »');
        if (!l42 && me.v42 && !me.hash) return fail('Ajoute d’abord un mot de passe, sinon tu ne pourras plus te connecter');
        me.v42 = false; // a typed login is not verified
        if (l42 && !L42_RE.test(l42)) return fail('Login 42 : 2 à 20 caractères, lettres, chiffres ou -');
        if (l42 && l42 !== me.login42) { const owner = await s.get('l42/' + l42); if (owner && owner !== me.id) return fail('Ce login 42 est déjà lié à un autre compte'); }
        if (me.login42 && me.login42 !== l42) await s.delete('l42/' + me.login42);
        me.login42 = l42 || null;
        if (l42) await s.set('l42/' + l42, me.id);
      }
      delete me._tok; await putUser(s, me);
      return json({ me: { ...pub(me), hasPass: !!me.hash } });
    }

    // ------------------------------------------------------------ cloud save
    if (path === 'save' && M === 'GET') {
      const sv = await s.get('saves/' + me.id, { type: 'json' });
      return json({ save: sv ? sv.data : null, at: sv ? sv.at : 0 });
    }
    if (path === 'save' && M === 'PUT') {
      if (!body.data || typeof body.data !== 'object') return fail('Sauvegarde vide');
      await s.setJSON('saves/' + me.id, { at: Date.now(), data: body.data });
      const p = cleanProfile(body.profile);
      if (p) { me.profile = p; me.seen = Date.now(); delete me._tok; await putUser(s, me); }
      return json({ ok: true, at: Date.now() });
    }

    // ------------------------------------------------------------ friends
    if (path === 'friends/add' && M === 'POST') {
      const o = await getUser(s, low(body.to));
      if (!o) return fail('Ce compte n’existe pas', 404);
      if (o.id === me.id) return fail('C’est toi !');
      delete me._tok;
      if ((me.friends || []).includes(o.id)) return json({ status: 'friends' });
      if ((me.reqIn || []).includes(o.id)) { await linkFriends(s, me, o); return json({ status: 'friends' }); }
      me.reqOut = [...new Set([...(me.reqOut || []), o.id])].slice(-MAX_FRIENDS);
      o.reqIn = [...new Set([...(o.reqIn || []), me.id])].slice(-MAX_FRIENDS);
      await putUser(s, me); await putUser(s, o);
      return json({ status: 'sent' });
    }
    if (path === 'friends/accept' && M === 'POST') {
      const o = await getUser(s, low(body.from));
      if (!o || !(me.reqIn || []).includes(o.id)) return fail('Plus de demande de cette personne');
      delete me._tok; await linkFriends(s, me, o);
      return json({ status: 'friends' });
    }
    if ((path === 'friends/decline' || path === 'friends/remove') && M === 'POST') {
      const o = await getUser(s, low(body.who)); delete me._tok;
      const drop = (x, id) => { x.friends = (x.friends || []).filter((i) => i !== id); x.reqIn = (x.reqIn || []).filter((i) => i !== id); x.reqOut = (x.reqOut || []).filter((i) => i !== id); };
      drop(me, low(body.who)); await putUser(s, me);
      if (o) { drop(o, me.id); await putUser(s, o); }
      return json({ ok: true });
    }

    // ------------------------------------------------------------ referral: a new player enters a friend's code, both get an egg
    if (path === 'referral' && M === 'POST') {
      if (me.refBy) return fail('Tu as déjà utilisé un code de parrainage');
      if (Date.now() - me.created > REF_DAYS * DAY) return fail(`Le code se met dans les ${REF_DAYS} jours après l’inscription`);
      let code = low(body.code).replace(/[^a-z0-9_-]/g, '');
      if (!(await getUser(s, code))) { const via42 = await s.get('l42/' + code); if (via42) code = via42; }
      const o = await getUser(s, code);
      if (!o) return fail('Ce code n’existe pas');
      if (o.id === me.id) return fail('Tu ne peux pas te parrainer toi-même');
      if (o.created > me.created) return fail('Ce compte a été créé après le tien');
      delete me._tok;
      me.refBy = o.id; o.refs = (o.refs || 0) + 1;
      await linkFriends(s, me, o); // also saves both
      const g = { id: randomBytes(8).toString('hex'), type: 'egg', from: me.name, at: Date.now(), msg: `${me.name} s’est inscrit·e avec ton code !`, egg: refEgg() };
      await s.setJSON(`gifts/${o.id}/${g.id}`, g);
      return json({ ok: true, from: o.name, egg: refEgg() });
    }

    // ------------------------------------------------------------ fish gifts between friends
    if (path === 'gift' && M === 'POST') {
      const o = await getUser(s, low(body.to));
      if (!o || !(me.friends || []).includes(o.id)) return fail('Tu ne peux envoyer qu’à tes ami·es');
      const { blobs } = await s.list({ prefix: 'gifts/' + o.id + '/' });
      if (blobs.length >= MAX_GIFTS) return fail('Sa boîte à cadeaux est pleine');
      const f = body.fish || {};
      const g = { id: randomBytes(8).toString('hex'), from: me.name, at: Date.now(), msg: clip(body.msg, 120), fish: { ...cleanFish(f), fed: +f.fed || 0 } };
      await s.setJSON(`gifts/${o.id}/${g.id}`, g);
      await setOwner(s, g.fish.sp, o);
      return json({ ok: true });
    }
    if (path === 'gift/claim' && M === 'POST') {
      const key = `gifts/${me.id}/${String(body.id || '').replace(/[^a-f0-9]/g, '')}`;
      const g = await s.get(key, { type: 'json' });
      if (!g) return fail('Ce cadeau a déjà été récupéré', 404);
      await s.delete(key);
      return json({ gift: g });
    }

    // ------------------------------------------------------------ fish trades: my fish against one from a friend's showcase
    // the offered fish leaves the sender's game right away; it comes back as a gift if the friend says no
    if (path === 'trade' && M === 'POST') {
      const o = await getUser(s, low(body.to));
      if (!o || o.id === me.id) return fail('Personne introuvable');
      const wsp = String(body.want || ''), own = await s.get(spKey(wsp), { type: 'json' });
      if (!own || own.u !== o.id) return fail('Cette personne n’a plus ce poisson');
      const all = (o.profile?.tanks || []).flatMap((t) => t.fish || []).concat(o.profile?.showcase || []);
      const want = { ...(all.find((x) => x.sp === wsp) || { name: wsp }), sp: wsp };
      const { blobs } = await s.list({ prefix: 'trades/' + o.id + '/' });
      if (blobs.length >= 20) return fail('Trop de propositions en attente chez cette personne');
      const f = body.fish || {};
      const t = { id: randomBytes(8).toString('hex'), from: me.id, fromName: me.name, at: Date.now(), msg: clip(body.msg, 120), give: { ...cleanFish(f), fed: +f.fed || 0 }, want };
      await s.setJSON(`trades/${o.id}/${t.id}`, t);
      return json({ ok: true });
    }
    if (path === 'trade/accept' || path === 'trade/decline') {
      if (M !== 'POST') return fail('Introuvable', 404);
      const key = `trades/${me.id}/${String(body.id || '').replace(/[^a-f0-9]/g, '')}`, t = await s.get(key, { type: 'json' });
      if (!t) return fail('Cette proposition n’existe plus', 404);
      const f = body.fish || {};
      if (path === 'trade/accept' && f.sp !== t.want.sp) return fail('Ce n’est pas le poisson demandé');
      if (path === 'trade/accept') { await setOwner(s, t.give.sp, me); await setOwner(s, t.want.sp, { id: t.from, name: t.fromName }); }
      await s.delete(key);
      const back = path === 'trade/accept'
        ? { id: randomBytes(8).toString('hex'), from: me.name, at: Date.now(), msg: `Échange accepté contre ton ${t.give.name} !`, fish: { ...cleanFish(f), fed: +f.fed || 0 } }
        : { id: randomBytes(8).toString('hex'), from: me.name, at: Date.now(), msg: `Échange refusé, ${t.give.name} te revient.`, fish: t.give };
      await s.setJSON(`gifts/${t.from}/${back.id}`, back);
      return json({ trade: t });
    }

    // ------------------------------------------------------------ species ownership
    if (path === 'species/hatch' && M === 'POST') {
      const r = RORD.includes(body.r) ? body.r : 'C', sp = pickFree(await ownedSet(s), r, body.hue);
      if (!sp) return fail('Toutes les espèces ont déjà un·e propriétaire !');
      await setOwner(s, sp, me, clip(body.fid, 24));
      return json({ sp });
    }
    if (path === 'species/release' && M === 'POST') { // sold to a collector: the species can be born again in someone's egg
      const o = await s.get(spKey(body.sp), { type: 'json' });
      if (o && o.u === me.id) await s.delete(spKey(body.sp));
      return json({ ok: true });
    }
    if (path === 'species/claim' && M === 'POST') { // fish from before the one-per-species rule, or brought in with a code
      const taken = await ownedSet(s), out = {};
      for (const it of (body.list || []).slice(0, 60)) {
        const sp = String(it.sp || ''), fid = clip(it.fid, 24); if (!SP_R.has(sp)) continue;
        const o = taken.has(sp) ? await s.get(spKey(sp), { type: 'json' }) : null;
        if (!o) { await setOwner(s, sp, me, fid); taken.add(sp); out[fid] = sp; continue; }
        if (o.u === me.id && (!o.fid || o.fid === fid)) { out[fid] = sp; continue; }
        const nsp = pickFree(taken, SP_R.get(sp).r, SP_R.get(sp).h); if (!nsp) continue;
        await setOwner(s, nsp, me, fid); taken.add(nsp); out[fid] = nsp; // already someone else's: it is reborn as another free species of the same rarity
      }
      return json({ map: out });
    }

    // ------------------------------------------------------------ auctions
    if (path === 'auction/create' && M === 'POST') {
      const mine = (await settleAuctions(s)).filter((a) => a.seller === me.id);
      if (mine.length >= AUC_MAX) return fail(`${AUC_MAX} enchères en cours maximum`);
      const f = body.fish || {}, hours = AUC_HOURS.includes(+body.hours) ? +body.hours : 6, min = Math.max(1, Math.min(1e7, Math.round(+body.min || 1)));
      const a = { id: randomBytes(8).toString('hex'), seller: me.id, sellerName: me.name, fish: { ...cleanFish(f), fed: +f.fed || 0 }, min, start: Date.now(), end: Date.now() + hours * 3600e3, bid: null, bids: 0 };
      await s.setJSON('auctions/' + a.id, a);
      return json({ auction: a });
    }
    if (path === 'auction/bid' && M === 'POST') {
      const key = 'auctions/' + String(body.id || '').replace(/[^a-f0-9]/g, ''), a = await s.get(key, { type: 'json' });
      if (!a || a.end < Date.now()) return fail('Cette enchère est terminée', 404);
      if (a.seller === me.id) return fail('Tu ne peux pas enchérir sur ta propre vente');
      if (a.bid && a.bid.by === me.id) return fail('Tu as déjà la meilleure offre');
      const need = a.bid ? a.bid.amount + Math.max(1, Math.ceil(a.bid.amount * 0.05)) : a.min, amount = Math.round(+body.amount || 0);
      if (amount < need) return fail(`Il faut au moins ${need} octets`);
      if (a.bid) await sendGift(s, a.bid.by, { type: 'octets', from: me.name, auction: true, amount: a.bid.amount, msg: `${me.name} a surenchéri sur ${a.fish.name} : tes ${a.bid.amount} octets te reviennent.` });
      a.bid = { by: me.id, name: me.name, amount }; a.bids = (a.bids || 0) + 1;
      if (a.end - Date.now() < AUC_SNIPE) a.end = Date.now() + AUC_SNIPE; // a late bid gives others 2 more minutes
      await s.setJSON(key, a);
      return json({ auction: a });
    }

    return fail('Introuvable', 404);
  } catch (e) {
    console.error(e);
    return fail('Le serveur a eu un souci, réessaie', 500);
  }
};
