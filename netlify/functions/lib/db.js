// Database access. On Netlify: Netlify Database (Postgres, NETLIFY_DB_URL).
// In local dev (dev/server.js): PGlite, a real Postgres compiled to WebAssembly, kept in .localdb/.
// Every function that moves Octets or cards is a single SQL function call, so it is one transaction:
// it either fully happens or not at all.
import { SCHEMA, SCHEMA_VERSION } from './schema.js';
import { RULES_VERSION, RARITIES, BOOSTERS } from '../../../shared/rules.js';
import { CARDS } from '../../../shared/catalog.js';
import { createHash } from 'node:crypto';

let run = null;
let ready = null;

async function connect() {
  if (globalThis.__localPg) { const pg = globalThis.__localPg; return async (text, params) => (await pg.query(text, params)).rows; }
  // Netlify Database (NETLIFY_DB_URL, credentials may rotate: the package handles it)
  if (process.env.NETLIFY_DB_URL || globalThis.Netlify?.env?.get?.('NETLIFY_DB_URL')) {
    const { getDatabase } = await import('@netlify/database');
    const d = getDatabase();
    if (d.driver === 'serverless') return (text, params) => d.httpClient.query(text, params);
    return async (text, params) => (await d.pool.query(text, params)).rows;
  }
  const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error('NO_DATABASE');
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  return (text, params) => sql.query(text, params);
}

// create the tables and functions, then sync rarities, boosters and cards from shared/ when versions change
async function migrate() {
  await run('create table if not exists meta (k text primary key, v text not null)');
  const meta = Object.fromEntries((await run('select k, v from meta')).map((r) => [r.k, r.v]));
  if (meta.schema !== String(SCHEMA_VERSION)) {
    for (const stmt of SCHEMA) await run(stmt);
    await run("insert into meta values ('schema', $1) on conflict (k) do update set v = excluded.v", [String(SCHEMA_VERSION)]);
  }
  const catalogSig = createHash('sha1').update(CARDS.map((c) => `${c.id}|${c.r}|${c.col}|${c.name}`).join('\n')).digest('hex').slice(0, 16);
  if (meta.rules !== String(RULES_VERSION) || meta.catalog !== catalogSig) {
    await run('select seed_rules($1::jsonb, $2::jsonb, $3::jsonb)', [
      JSON.stringify(RARITIES.map(({ code, rank, name, sell }) => ({ code, rank, name, sell }))),
      JSON.stringify(BOOSTERS.map(({ id, name, price, size, collection, odds, min_rank, sort }) => ({ id, name, price, size, collection, odds, min_rank, sort }))),
      JSON.stringify(CARDS.map((c) => ({ id: c.id, collection: c.col, rarity: c.r, name: c.name }))),
    ]);
    await run("insert into meta values ('rules', $1) on conflict (k) do update set v = excluded.v", [String(RULES_VERSION)]);
    await run("insert into meta values ('catalog', $1) on conflict (k) do update set v = excluded.v", [catalogSig]);
  }
}

export async function q(text, params = []) {
  if (!run) run = await connect();
  if (!ready) ready = migrate().catch((e) => { ready = null; throw e; });
  await ready;
  return run(text, params);
}
export const one = async (text, params) => (await q(text, params))[0] || null;
