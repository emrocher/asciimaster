// asciimaster — the card game server. Accounts, collection, boosters and Octets.
// The client never says how many Octets it has or which cards it got: it asks, and the database decides.
import { scryptSync, randomBytes, timingSafeEqual, createHmac, randomInt } from 'node:crypto';
import { q, one } from './lib/db.js';
import { START_OCTETS, DAILY, XP, ADS, levelOf, FREE_PACK } from '../../shared/rules.js';

export const config = { path: '/api/*' };

const SESSION_DAYS = 120;
const NAME_RE = /^[a-z0-9_-]{3,16}$/, L42_RE = /^[a-z0-9-]{2,20}$/;
const MAX_BODY = 20_000;

// 42 sign-in (OAuth): the app id is public (it shows in the 42 sign-in address); the secret stays in the env (FT_SECRET)
const FT_UID = process.env.FT_UID || 'u-s4t2ud-ccacd66d0ab83f321470aa66b6ad75d923971186a9d1c1f8afe3b466b1000c45';
const ft42On = () => !!(FT_UID && process.env.FT_SECRET);
const ftRedirect = (url) => process.env.FT_REDIRECT || url.origin + '/api/42/callback';
const backTo = (url, frag) => new Response(null, { status: 302, headers: { location: url.origin + '/#' + new URLSearchParams(frag).toString(), 'cache-control': 'no-store' } });

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (msg, status = 400) => json({ error: msg }, status);
const low = (s) => String(s || '').trim().toLowerCase();

// errors raised by the SQL functions, in words
const ERR = {
  NO_FUNDS: ['Pas assez d’Octets.', 402], NOT_YOURS: ['Une de ces cartes n’est plus dans ton album.', 409],
  ALREADY: ['Déjà récupéré aujourd’hui. Reviens demain !', 409], NO_PACK: ['Ce booster n’est plus dans ta réserve.', 409], NO_BOOSTER: ['Ce booster n’est plus en vente.', 404],
  NOTHING: ['Aucune carte choisie.', 400], TOO_MANY: ['Trop de cartes d’un coup.', 400], NO_USER: ['Compte introuvable.', 404],
  EMPTY_POOL: ['Ce booster est vide pour l’instant.', 500],
  AD_LIMIT: ['Plus de pubs pour aujourd’hui. Reviens demain !', 429], AD_WAIT: ['Petite pause entre deux pubs, réessaie dans quelques secondes.', 429],
  AD_EARLY: ['La pub n’était pas finie.', 400], AD_GONE: ['Cette pub a expiré, relance-en une.', 409],
};
const sqlErr = (e) => { const m = String(e?.message || '').match(/\b([A-Z_]{4,})\b/); return m && ERR[m[1]] ? fail(...ERR[m[1]]) : null; };

function hashPass(pass, salt = randomBytes(16).toString('hex')) { return { salt, hash: scryptSync(pass, salt, 32).toString('hex') }; }
function checkPass(pass, u) { if (!u.hash) return false; const h = scryptSync(pass, u.salt, 32); return timingSafeEqual(h, Buffer.from(u.hash, 'hex')); }

async function auth(req) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(tok)) return null;
  const u = await one('select u.* from sessions s join users u on u.id = s.user_id where s.token = $1 and s.exp > now()', [tok]);
  if (u) { u._tok = tok; if (Date.now() - new Date(u.seen_at) > 5 * 60e3) await q('update users set seen_at = now() where id = $1', [u.id]); }
  return u;
}
async function newSession(u) {
  const tok = randomBytes(24).toString('base64url');
  await q(`insert into sessions (token, user_id, exp) values ($1, $2, now() + interval '${SESSION_DAYS} days')`, [tok, u.id]);
  return tok;
}
const todayParis = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const isoDay = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));

// what the player sees about themself
// which booster the gift of the day is (server side, crypto random)
function drawFree() {
  const ent = Object.entries(FREE_PACK), tot = ent.reduce((a, [, w]) => a + w, 0);
  let x = randomInt(0, tot * 100) / 100;
  for (const [id, w] of ent) if ((x -= w) < 0) return id;
  return ent[0][0];
}

async function meView(u) {
  const today0 = todayParis();
  const gifted = (u.last_free ? isoDay(u.last_free) : null) !== today0 ? !!(await one('select grant_free($1, $2) as id', [u.id, drawFree()])).id : false;
  const packs = await q('select id, booster_id, source from user_packs where user_id = $1 order by id', [u.id]);
  const st = await one(`select count(*)::int as copies, count(distinct card_id)::int as unique_cards,
      count(*) filter (where state = 'auction')::int as on_market
    from copies where owner_id = $1 and state in ('album', 'auction')`, [u.id]);
  const ad = await one(`select count(*) filter (where day = (now() at time zone 'Europe/Paris')::date and claimed_at is not null)::int as today,
      extract(epoch from max(claimed_at))::float8 as last from ad_views where user_id = $1`, [u.id]);
  const xp = +u.xp, last = u.last_daily ? isoDay(u.last_daily) : null, today = todayParis();
  const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
  const streak = last === today || last === yesterday ? u.streak : 0;
  return {
    id: u.id, name: u.name, login42: u.login42, v42: u.v42, bio: u.bio, created: u.created_at,
    octets: +u.octets, xp, level: levelOf(xp), streak,
    daily: { ready: last !== today, next: DAILY[streak % DAILY.length] },
    packs: packs.map((p) => [+p.id, p.booster_id, p.source]), gifted,
    stats: st,
    ads: { today: ad.today, left: Math.max(0, ADS.perDay - ad.today), next: ADS.rewards[ad.today % ADS.rewards.length], step: ad.today % ADS.rewards.length,
      wait: ad.last ? Math.max(0, Math.ceil(ad.last + ADS.cooldown - Date.now() / 1000)) : 0 },
  };
}
async function createUser({ id, name, pass, login42 = null, v42 = false }) {
  const h = pass ? hashPass(pass) : { salt: null, hash: null };
  await q('select create_user($1, $2, $3, $4, $5, $6, $7)', [id, name, h.salt, h.hash, login42, v42, START_OCTETS]);
  return one('select * from users where id = $1', [id]);
}

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const M = req.method;
  let body = {};
  if (M === 'POST') {
    try { const txt = await req.text(); if (txt.length > MAX_BODY) return fail('Requête trop grosse', 413); body = txt ? JSON.parse(txt) : {}; }
    catch { return fail('Requête illisible'); }
  }

  try {
    // ------------------------------------------------------------ public
    if (path === 'config' && M === 'GET') {
      const [rarities, boosters] = await Promise.all([
        q('select code, rank, name, sell from rarities order by rank'),
        q('select id, name, price, size, collection, odds, min_rank, sort from boosters where active order by sort'),
      ]);
      return json({ oauth42: ft42On(), start: START_OCTETS, daily: DAILY, ads: ADS, rarities, boosters });
    }
    // the latest big pulls, for the home page news
    if (path === 'feed' && M === 'GET') {
      const rows = await q(`select c.card_id as card, c.serial, k.rarity as r, u.name as who, c.created_at as at
        from copies c join cards k on k.id = c.card_id join rarities r on r.code = k.rarity join users u on u.id = c.owner_id
        where r.rank >= 4 and c.source like 'booster:%' order by c.created_at desc limit 12`);
      const totals = await one(`select (select count(*) from users)::int as players, (select count(*) from openings)::int as boosters`);
      return json({ pulls: rows, ...totals });
    }

    // ------------------------------------------------------------ accounts
    if (path === 'signup' && M === 'POST') {
      const id = low(body.name), pass = String(body.pass || '');
      if (!NAME_RE.test(id)) return fail('Pseudo : 3 à 16 caractères, lettres, chiffres, - ou _');
      if (pass.length < 6) return fail('Mot de passe : au moins 6 caractères');
      if (await one('select 1 from users where id = $1', [id])) return fail('Ce pseudo est déjà pris');
      let u;
      try { u = await createUser({ id, name: String(body.name).trim().slice(0, 16), pass }); }
      catch (e) { if (/duplicate|unique/i.test(e.message)) return fail('Ce pseudo est déjà pris'); throw e; }
      return json({ token: await newSession(u), me: await meView(u) });
    }
    if (path === 'login' && M === 'POST') {
      const id = low(body.name);
      const u = await one('select * from users where id = $1 or login42 = $1 order by (id = $1) desc limit 1', [id]);
      if (u && !u.hash) return fail('Ce compte se connecte avec 42 (bouton « Continuer avec 42 »).', 401);
      if (!u || !checkPass(String(body.pass || ''), u)) return fail('Pseudo ou mot de passe incorrect', 401);
      return json({ token: await newSession(u), me: await meView(u) });
    }

    // ------------------------------------------------------------ 42 sign-in (the edge function callback42.js does step 2)
    if (path === '42/start' && M === 'POST') {
      if (!ft42On()) return fail('La connexion 42 n’est pas encore activée');
      const mode = body.mode === 'link' ? 'link' : 'login';
      let uid = null;
      if (mode === 'link') { const me0 = await auth(req); if (!me0) return fail('Connecte-toi d’abord', 401); uid = me0.id; }
      const state = randomBytes(18).toString('base64url');
      await q(`insert into oauth_states (state, mode, user_id, exp) values ($1, $2, $3, now() + interval '10 minutes')`, [state, mode, uid]);
      const p = new URLSearchParams({ client_id: FT_UID, redirect_uri: ftRedirect(url), response_type: 'code', scope: 'public', state });
      return json({ url: 'https://api.intra.42.fr/oauth/authorize?' + p });
    }
    if (path === '42/finish' && M === 'GET') {
      const sp = url.searchParams, l42 = low(sp.get('login')), st = sp.get('state') || '', ts = +sp.get('ts') || 0, sig = sp.get('sig') || '';
      const good = createHmac('sha256', process.env.FT_SECRET || '').update(`${l42}.${st}.${ts}`).digest('hex');
      if (!process.env.FT_SECRET || sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good)) || Math.abs(Date.now() - ts) > 5 * 60e3)
        return backTo(url, { e42: 'Le lien 42 a expiré, réessaie.' });
      const O = /^[A-Za-z0-9_-]{10,}$/.test(st) ? await one('delete from oauth_states where state = $1 and exp > now() returning *', [st]) : null;
      if (!O) return backTo(url, { e42: 'Le lien 42 a expiré, réessaie.' });
      if (!L42_RE.test(l42)) return backTo(url, { e42: 'Login 42 inattendu.' });
      const owner = await one('select * from users where login42 = $1', [l42]);
      if (O.mode === 'link') {
        if (owner && owner.id !== O.user_id) return backTo(url, { e42: `Ce compte 42 est déjà lié au compte ${owner.name}.` });
        await q('update users set login42 = $1, v42 = true where id = $2', [l42, O.user_id]);
        return backTo(url, { l42 });
      }
      if (owner) return backTo(url, { t42: await newSession(owner) });
      // first time with 42: a new account named after the 42 login
      let id = l42.slice(0, 16); if (id.length < 3) id = (id + '-42').slice(0, 16);
      for (let k = 0; await one('select 1 from users where id = $1', [id]); k++) id = l42.slice(0, 11) + '-' + (k ? Math.floor(Math.random() * 999) : '42');
      const nu = await createUser({ id, name: id, login42: l42, v42: true });
      return backTo(url, { t42: await newSession(nu), new: '1' });
    }

    // ------------------------------------------------------------ everything below needs an account
    const me = await auth(req);
    if (!me) return fail('Connecte-toi', 401);

    if (path === 'logout' && M === 'POST') { await q('delete from sessions where token = $1', [me._tok]); return json({ ok: true }); }
    if (path === 'me' && M === 'GET') return json({ me: await meView(me) });

    // the whole collection, compact: [copy id, card id, serial, state]
    if (path === 'collection' && M === 'GET') {
      const rows = await q(`select id, card_id, serial, state from copies where owner_id = $1 and state in ('album', 'auction') order by id`, [me.id]);
      return json({ copies: rows.map((r) => [+r.id, r.card_id, r.serial, r.state]) });
    }

    if (path === 'open' && M === 'POST') {
      const res = await q('select open_booster($1, $2, $3, $4) as r', [me.id, String(body.booster || ''), XP.booster, XP.newCard]);
      const r = res[0].r;
      const u = await one('select * from users where id = $1', [me.id]);
      return json({ ...r, me: await meView(u) });
    }

    if (path === 'buy' && M === 'POST') {
      const r = (await q('select buy_pack($1, $2) as r', [me.id, String(body.booster || '')]))[0].r;
      return json({ ...r, me: await meView(await one('select * from users where id = $1', [me.id])) });
    }
    if (path === 'pack/open' && M === 'POST') {
      const r = (await q('select open_pack($1, $2, $3, $4) as r', [me.id, Math.floor(+body.pack) || 0, XP.booster, XP.newCard]))[0].r;
      const u = await one('select * from users where id = $1', [me.id]);
      return json({ ...r, me: await meView(u) });
    }

    if (path === 'sell' && M === 'POST') {
      const ids = (Array.isArray(body.ids) ? body.ids : []).map((x) => Math.floor(+x)).filter((x) => x > 0);
      const r = (await q('select quick_sell($1, $2::bigint[]) as r', [me.id, ids]))[0].r;
      return json({ ...r, me: await meView(await one('select * from users where id = $1', [me.id])) });
    }

    if (path === 'daily' && M === 'POST') {
      const r = (await q('select claim_daily($1, $2::int[], $3) as r', [me.id, DAILY, XP.daily]))[0].r;
      return json({ ...r, me: await meView(await one('select * from users where id = $1', [me.id])) });
    }

    if (path === 'ad/start' && M === 'POST') return json((await q('select ad_start($1, $2, $3) as r', [me.id, ADS.perDay, ADS.cooldown]))[0].r);
    if (path === 'ad/claim' && M === 'POST') {
      const r = (await q('select ad_claim($1, $2, $3, $4::int[], $5) as r', [me.id, Math.floor(+body.ad) || 0, ADS.seconds, ADS.rewards, ADS.perDay]))[0].r;
      return json({ ...r, me: await meView(await one('select * from users where id = $1', [me.id])) });
    }

    if (path === 'history' && M === 'GET') {
      const before = Math.floor(+url.searchParams.get('before')) || 9e15;
      if (url.searchParams.get('type') === 'openings') {
        const rows = await q('select id, booster_id, price, cards, created_at from openings where user_id = $1 and id < $2 order by id desc limit 30', [me.id, before]);
        return json({ openings: rows });
      }
      const rows = await q('select id, delta, balance, kind, ref, created_at from ledger where user_id = $1 and id < $2 order by id desc limit 50', [me.id, before]);
      return json({ ledger: rows.map((r) => ({ ...r, id: +r.id, delta: +r.delta, balance: +r.balance })) });
    }

    return fail('Introuvable', 404);
  } catch (e) {
    const known = sqlErr(e);
    if (known) return known;
    console.error(e);
    return fail('Le serveur a eu un souci, réessaie dans un instant.', 500);
  }
};
