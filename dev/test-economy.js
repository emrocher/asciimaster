// Economy checks against a fresh in-memory database: node dev/test-economy.js
import { PGlite } from '@electric-sql/pglite';
globalThis.__localPg = new PGlite();
const { default: api } = await import('../netlify/functions/api.mjs');
const { q } = await import('../netlify/functions/lib/db.js');
const { BOOSTERS, RARITY } = await import('../shared/rules.js');

let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const call = async (path, { tok, body, method } = {}) => {
  const r = await api(new Request('http://x/api/' + path, { method: method || (body ? 'POST' : 'GET'), headers: tok ? { authorization: 'Bearer ' + tok } : {}, body: body ? JSON.stringify(body) : undefined }));
  return { status: r.status, ...(await r.json()) };
};

console.log('accounts');
let r = await call('signup', { body: { name: 'zzAlice', pass: 'secret1' } });
ok(r.token && r.me.octets === 10, 'signup gives 10 Octets');
const A = r.token;
ok((await call('signup', { body: { name: 'zzalice', pass: 'secret1' } })).status === 400, 'pseudo taken (case-insensitive)');
ok((await call('login', { body: { name: 'zzalice', pass: 'nope' } })).status === 401, 'wrong password refused');
ok((await call('login', { body: { name: 'zzalice', pass: 'secret1' } })).token, 'login works');
ok((await call('me')).status === 401, 'no token = 401');

console.log('booster');
r = await call('open', { tok: A, body: { booster: 'std' } });
ok(r.cards?.length === 5 && r.balance === 0, '5 cards, balance 10 → 0');
ok(r.cards.some((c) => RARITY[c.r].rank >= 2), 'at least one peu commune or better');
ok(r.me.octets === 0 && r.me.xp > 0, 'me updated with xp');
const first = r.cards;
r = await call('open', { tok: A, body: { booster: 'std' } });
ok(r.status === 402, 'no Octets = refused (' + r.error + ')');
ok((await call('collection', { tok: A })).copies.length === 5, 'collection has exactly 5 cards');
ok((await call('open', { tok: A, body: { booster: 'nope' } })).status === 404, 'unknown booster refused');

console.log('quick sale');
const ids = first.map((c) => c.id), gain = first.reduce((s, c) => s + RARITY[c.r].sell, 0);
r = await call('sell', { tok: A, body: { ids: [ids[0], ids[1]] } });
ok(r.balance === RARITY[first[0].r].sell + RARITY[first[1].r].sell, 'sold 2 cards for their price');
r = await call('sell', { tok: A, body: { ids: [ids[0], ids[2]] } });
ok(r.status === 409, 'selling an already sold card cancels everything');
ok((await call('collection', { tok: A })).copies.length === 3, 'card 3 still in album after the refused sale');
r = await call('signup', { body: { name: 'zzBob', pass: 'secret2' } });
const B = r.token;
ok((await call('sell', { tok: B, body: { ids: [ids[2]] } })).status === 409, 'cannot sell someone else’s card');
const both = await Promise.all([call('sell', { tok: A, body: { ids: [ids[2]] } }), call('sell', { tok: A, body: { ids: [ids[2]] } })]);
ok(both.filter((x) => x.status === 200).length === 1, 'same card sold twice at once: only one sale passes');

console.log('daily');
r = await call('daily', { tok: B, body: {} });
ok(r.amount === 3 && r.balance === 13 && r.streak === 1, 'daily +3, streak 1');
ok((await call('daily', { tok: B, body: {} })).status === 409, 'second daily refused');
await q(`update users set last_daily = last_daily - 1 where id = 'zzbob'`);
r = await call('daily', { tok: B, body: {} });
ok(r.streak === 2, 'streak continues the next day');
await q(`update users set last_daily = last_daily - 3 where id = 'zzbob'`);
ok((await call('daily', { tok: B, body: {} })).streak === 1, 'streak resets after a missed day');

console.log('ledger');
const L = (await call('history', { tok: A })).ledger;
const sum = L.reduce((s, e) => s + e.delta, 0);
const bal = (await call('me', { tok: A })).me.octets;
ok(sum === bal, `ledger sums to the balance (${sum} = ${bal})`);
ok(L.every((e, i) => i === L.length - 1 || e.balance === L[i + 1].balance + e.delta), 'every line chains to the previous balance');

console.log('cannot cheat');
r = await call('me', { tok: A, body: { octets: 9999 } });
ok(r.status === 404 && (await call('me', { tok: A })).me.octets === bal, 'POST me with octets does nothing');
ok((await call('sell', { tok: A, body: { ids: ['1 or 1=1'] } })).status === 400, 'garbage ids refused');

console.log('ads');
let ad = await call('ad/start', { tok: B, body: {} });
ok(ad.ad > 0, 'ad started');
ok((await call('ad/claim', { tok: B, body: { ad: ad.ad } })).status === 400, 'claim before the end refused');
await q(`update ad_views set started_at = now() - interval '16 seconds' where id = $1`, [ad.ad]);
const before = (await call('me', { tok: B })).me.octets;
r = await call('ad/claim', { tok: B, body: { ad: ad.ad } });
ok(r.amount === 3 && r.balance === before + 3, 'reward +3 after 15 s');
ok((await call('ad/claim', { tok: B, body: { ad: ad.ad } })).status === 409, 'same ad cannot be claimed twice');
ok((await call('ad/start', { tok: B, body: {} })).status === 429, 'cooldown between two ads');
ok((await call('ad/claim', { tok: A, body: { ad: ad.ad } })).status === 409, 'cannot claim someone else’s ad');
for (let k = 0; k < 8; k++) { await q(`update ad_views set claimed_at = now() - interval '1 minute' where user_id = 'zzbob'`); const a = await call('ad/start', { tok: B, body: {} }); await q(`update ad_views set started_at = now() - interval '16 seconds' where id = $1`, [a.ad]); await call('ad/claim', { tok: B, body: { ad: a.ad } }); }
await q(`update ad_views set claimed_at = now() - interval '1 minute' where user_id = 'zzbob'`);
ok((await call('ad/start', { tok: B, body: {} })).status === 429, 'daily cap of 9 ads');
const adSum = (await q(`select sum(reward)::int as s from ad_views where user_id = 'zzbob'`))[0].s;
ok(adSum === 30, '9 ads = 30 Octets (3 boosters)');

console.log('booster stock and gift of the day');
r = await call('signup', { body: { name: 'zzCarl', pass: 'secret3' } }); const Cc = r.token;
ok(r.me.packs.length === 1 && r.me.packs[0][2] === 'gift', 'a new player finds the gift of the day in the stock');
r = await call('me', { tok: Cc });
ok(r.me.packs.length === 1 && !r.me.gifted, 'coming back the same day: no second gift');
const gid = r.me.packs[0][0];
const two = await Promise.all([call('pack/open', { tok: Cc, body: { pack: gid } }), call('pack/open', { tok: Cc, body: { pack: gid } })]);
const won = two.filter((x) => x.status === 200);
ok(won.length === 1, 'double click: the pack opens only once');
ok(won[0].cards.length === 5 && won[0].me.octets === 10 && won[0].me.packs.length === 0, 'gift: 5 cards, no Octets spent, stock empty');
r = await call('buy', { tok: Cc, body: { booster: 'std' } });
ok(r.balance === 0 && r.me.packs.length === 1 && r.me.packs[0][1] === 'std', 'buy to keep: 10 Octets taken, pack in stock, not opened');
ok((await call('buy', { tok: Cc, body: { booster: 'std' } })).status === 402, 'cannot buy to keep without Octets');
r = await call('pack/open', { tok: Cc, body: { pack: r.me.packs[0][0] } });
ok(r.cards.length === 5, 'kept pack opens later');
ok((await q(`select price from openings where id = $1`, [r.opening]))[0].price === 10, 'its opening records the price paid');
ok((await call('pack/open', { tok: A, body: { pack: gid } })).status === 409, 'cannot open someone else’s pack');
await q(`update users set last_free = (now() at time zone 'Europe/Paris')::date - 5 where id = 'zzcarl'`);
r = await call('me', { tok: Cc });
ok(r.me.gifted && r.me.packs.length === 1, 'after 5 days away: one gift, not five');

console.log('friends, showcase, trades, gifts');
r = await call('signup', { body: { name: 'zzDana', pass: 'secret4' } }); const D = r.token;
r = await call('signup', { body: { name: 'zzEve', pass: 'secret5' } }); const E = r.token;
for (const T of [D, E]) { const m = (await call('me', { tok: T })).me; await call('pack/open', { tok: T, body: { pack: m.packs[0][0] } }); }
const cardsOf = async (T) => (await call('collection', { tok: T })).copies.map((c) => c[0]);
let dc = await cardsOf(D), ec = await cardsOf(E);
ok((await call('trade/propose', { tok: D, body: { to: 'zzeve', give: [dc[0]], want: [ec[0]] } })).status === 403, 'no trade before being friends');
ok((await call('player/zzeve/cards', { tok: D })).status === 403, 'cannot browse a stranger’s cards');
ok((await call('friend/add', { tok: D, body: { id: 'zzEve' } })).status === 'sent', 'friend request sent');
r = await call('me', { tok: E }); ok(r.me.social.requests === 1, 'Eve sees one request');
ok((await call('friend/add', { tok: E, body: { id: 'zzdana' } })).status === 'friends', 'asking back = accepting');
ok((await call('friends', { tok: D })).friends.length === 1, 'Dana has one friend');
ok((await call('player/zzeve/cards', { tok: D })).copies.length === 5, 'friend’s album visible');
r = await call('showcase', { tok: D, body: { ids: [dc[0], dc[1], ec[0]] } });
ok(r.showcase.length === 2, 'showcase keeps only my own cards');
ok((await call('player/zzdana', { tok: E })).player.showcase.length === 2, 'friend sees the showcase');
r = await call('trade/propose', { tok: D, body: { to: 'zzeve', give: [dc[0]], want: [ec[0], ec[1]], note: 'deal ?' } });
ok(r.trade > 0, 'trade proposed');
ok((await call('trade/answer', { tok: D, body: { id: r.trade, accept: true } })).status === 409, 'cannot accept your own proposal');
const acc = await Promise.all([call('trade/answer', { tok: E, body: { id: r.trade, accept: true } }), call('trade/answer', { tok: E, body: { id: r.trade, accept: true } })]);
ok(acc.filter((x) => x.status === 'accepted').length === 1, 'double accept: done once');
dc = await cardsOf(D); ec = await cardsOf(E);
ok(dc.length === 6 && ec.length === 4, 'cards swapped (1 for 2)');
r = await call('player/zzdana', { tok: E }); ok(r.player.showcase.length === 1, 'traded card leaves the showcase');
const t2 = await call('trade/propose', { tok: E, body: { to: 'zzdana', give: [ec[0]], want: [dc[0]] } });
await call('sell', { tok: E, body: { ids: [ec[0]] } });
ok((await call('trade/answer', { tok: D, body: { id: t2.trade, accept: true } })).status === 'failed', 'card sold meanwhile: trade fails, nothing moves');
ok((await cardsOf(D)).length === 6, 'nothing moved');
const t3 = await call('trade/propose', { tok: E, body: { to: 'zzdana', give: [ec[1]] } });
ok((await call('trade/answer', { tok: E, body: { id: t3.trade, accept: false } })).status === 'closed', 'proposer can cancel');
ok((await call('gift', { tok: D, body: { to: 'zzeve', ids: [dc[0], dc[1]] } })).given.length === 2, 'gift of 2 cards');
ok((await cardsOf(E)).length === 5 && (await cardsOf(D)).length === 4, 'gift moved at once');
r = await call('me', { tok: E }); ok(r.me.social.gifts === 1, 'Eve is told about the gift');
await call('trades', { tok: E }); r = await call('me', { tok: E }); ok(r.me.social.gifts === 0, 'seen after opening the exchanges');
ok((await call('gift', { tok: D, body: { to: 'zzeve', ids: [dc[0]] } })).status === 409, 'cannot give a card twice');
await call('friend/remove', { tok: E, body: { id: 'zzdana' } });
ok((await call('gift', { tok: D, body: { to: 'zzeve', ids: [dc[2]] } })).status === 403, 'no gift after unfriending');

console.log('odds (3000 boosters of each kind)');
await q(`update users set octets = 10000000 where id = 'zzbob'`);
for (const bo of BOOSTERS.filter((b) => ['std', 'kernel', 'p42'].includes(b.id))) {
  const n = {}; let worth = 0, wrongCol = 0, belowMin = 0;
  for (let i = 0; i < 3000; i++) {
    const res = (await q('select open_booster($1, $2, 0, 0) as r', ['zzbob', bo.id]))[0].r;
    for (const c of res.cards) { n[c.r] = (n[c.r] || 0) + 1; worth += RARITY[c.r].sell; }
    if (bo.collection) { const cols = await q('select distinct collection from cards where id = any($1)', [res.cards.map((c) => c.card)]); if (cols.some((x) => x.collection !== bo.collection)) wrongCol++; }
    if (!res.cards.some((c) => RARITY[c.r].rank >= bo.min_rank)) belowMin++;
  }
  const tot = Object.values(n).reduce((a, b) => a + b, 0);
  console.log(`  ${bo.id.padEnd(6)} ` + Object.keys(RARITY).map((k) => `${k} ${((n[k] || 0) / tot * 100).toFixed(2)}%`).join('  ') + `  | resale ${(worth / 3000).toFixed(2)} o for ${bo.price} o`);
  ok(belowMin === 0, `${bo.id}: guarantee always met`);
  if (bo.collection) ok(wrongCol === 0, `${bo.id}: only cards of its collection`);
}
const dupSerial = await q('select card_id, serial, count(*) from copies group by 1, 2 having count(*) > 1');
ok(dupSerial.length === 0, 'every serial number is unique');
const minted = await q('select k.id from cards k where minted <> (select count(*) from copies c where c.card_id = k.id)');
ok(minted.length === 0, 'minted counters match the copies');

console.log(fails ? `\n${fails} échec(s)` : '\ntout est bon');
process.exit(fails ? 1 : 0);
