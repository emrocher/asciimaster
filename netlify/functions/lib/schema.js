// The database. Bump SCHEMA_VERSION after any change: statements are re-run on the next server start,
// so each one must be safe to run again (if not exists / create or replace).
export const SCHEMA_VERSION = 4;

export const SCHEMA = [
  // ---------------------------------------------------------------- players
  `create table if not exists users (
    id text primary key,                 -- the pseudo in lower case
    name text not null,
    salt text, hash text,                -- null for 42-only accounts
    login42 text unique, v42 boolean not null default false,
    octets bigint not null default 0 check (octets >= 0),
    xp bigint not null default 0,
    streak int not null default 0, last_daily date,
    bio text not null default '',
    created_at timestamptz not null default now(),
    seen_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    token text primary key,
    user_id text not null references users(id) on delete cascade,
    exp timestamptz not null
  )`,
  `create index if not exists sessions_user on sessions(user_id)`,
  `create table if not exists oauth_states (state text primary key, mode text not null, user_id text, exp timestamptz not null)`,

  // ---------------------------------------------------------------- rules (seeded from shared/rules.js)
  `create table if not exists rarities (code text primary key, rank int not null unique, name text not null, sell int not null check (sell >= 0))`,
  `create table if not exists boosters (
    id text primary key, name text not null, price int not null check (price > 0), size int not null check (size between 1 and 20),
    collection text, odds jsonb not null, min_rank int not null default 0, sort int not null default 0, active boolean not null default true
  )`,
  `create table if not exists cards (
    id text primary key, collection text not null, rarity text not null references rarities(code), name text not null,
    minted int not null default 0,       -- how many copies exist: the next one gets serial minted + 1
    active boolean not null default true
  )`,

  // ---------------------------------------------------------------- what players own
  // one row per physical card. state: album (in the collection), auction (locked on the market), bank (sold back)
  `create table if not exists copies (
    id bigserial primary key,
    card_id text not null references cards(id),
    owner_id text not null references users(id),
    serial int not null,
    state text not null default 'album' check (state in ('album', 'auction', 'bank')),
    source text not null,
    created_at timestamptz not null default now(),
    changed_at timestamptz not null default now(),
    unique (card_id, serial)
  )`,
  `create index if not exists copies_owner on copies(owner_id, state)`,
  `create index if not exists copies_recent on copies(created_at desc)`,
  `create table if not exists openings (
    id bigserial primary key, user_id text not null references users(id), booster_id text not null,
    price int not null, cards jsonb not null, created_at timestamptz not null default now()
  )`,
  `create index if not exists openings_user on openings(user_id, created_at desc)`,
  // the journal: every change of balance, with the balance right after it
  `create table if not exists ledger (
    id bigserial primary key, user_id text not null references users(id),
    delta bigint not null, balance bigint not null, kind text not null, ref text,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists ledger_user on ledger(user_id, id desc)`,

  // ---------------------------------------------------------------- money: the only way balances change
  // the UPDATE locks the player's row, so two purchases at the same time are handled one after the other
  `create or replace function money(p_user text, p_delta bigint, p_kind text, p_ref text) returns bigint
  language plpgsql as $$
  declare b bigint;
  begin
    update users set octets = octets + p_delta where id = p_user and octets + p_delta >= 0 returning octets into b;
    if b is null then
      if not exists (select 1 from users where id = p_user) then raise exception 'NO_USER'; end if;
      raise exception 'NO_FUNDS';
    end if;
    insert into ledger (user_id, delta, balance, kind, ref) values (p_user, p_delta, b, p_kind, p_ref);
    return b;
  end $$`,

  `create or replace function create_user(p_id text, p_name text, p_salt text, p_hash text, p_login42 text, p_v42 boolean, p_start int)
  returns void language plpgsql as $$
  begin
    insert into users (id, name, salt, hash, login42, v42) values (p_id, p_name, p_salt, p_hash, p_login42, p_v42);
    perform money(p_id, p_start, 'welcome', null);
  end $$`,

  // a rarity drawn from the booster odds, only among rarities of rank >= p_min
  `create or replace function draw_rarity(p_odds jsonb, p_min int) returns text
  language plpgsql volatile as $$
  declare tot float8; x float8; rec record; last text;
  begin
    select sum(j.value::float8) into tot from jsonb_each_text(p_odds) j join rarities r on r.code = j.key where r.rank >= p_min;
    if tot is null or tot <= 0 then return (select code from rarities where rank >= p_min order by rank limit 1); end if;
    x := random() * tot;
    for rec in select j.key as code, j.value::float8 as w from jsonb_each_text(p_odds) j join rarities r on r.code = j.key
               where r.rank >= p_min order by r.rank loop
      x := x - rec.w; last := rec.code;
      if x < 0 then return rec.code; end if;
    end loop;
    return last;
  end $$`,

  `alter table users add column if not exists last_free date`,
  `drop function if exists open_booster(text, text, int, int)`,
  `create or replace function open_booster(p_user text, p_booster text, p_xp_booster int, p_xp_new int, p_free boolean default false) returns json
  language plpgsql as $$
  declare
    bo boosters%rowtype; bal bigint; i int; rr text; rk int; best int := 0;
    c record; ser int; cid bigint; isnew boolean; got jsonb := '[]'::jsonb; oid bigint; xp_gain int := p_xp_booster;
  begin
    select * into bo from boosters where id = p_booster and active;
    if not found then raise exception 'NO_BOOSTER'; end if;
    if p_free then select octets into bal from users where id = p_user; else bal := money(p_user, -bo.price, 'booster', p_booster); end if;
    for i in 1..bo.size loop
      if i = bo.size and best < bo.min_rank then rr := draw_rarity(bo.odds, bo.min_rank); else rr := draw_rarity(bo.odds, 0); end if;
      select rank into rk from rarities where code = rr;
      -- a random card of that rarity (or the closest lower rarity if the pool has none)
      select k.id, k.rarity, r.rank into c from cards k join rarities r on r.code = k.rarity
        where k.active and (bo.collection is null or k.collection = bo.collection) and r.rank <= rk
        order by r.rank desc, random() limit 1;
      if not found then raise exception 'EMPTY_POOL'; end if;
      if c.rank > best then best := c.rank; end if;
      update cards set minted = minted + 1 where id = c.id returning minted into ser;
      isnew := not exists (select 1 from copies where owner_id = p_user and card_id = c.id and state in ('album', 'auction'));
      insert into copies (card_id, owner_id, serial, source) values (c.id, p_user, ser, 'booster:' || p_booster) returning id into cid;
      if isnew then xp_gain := xp_gain + p_xp_new; end if;
      got := got || jsonb_build_array(jsonb_build_object('id', cid, 'card', c.id, 'serial', ser, 'r', c.rarity, 'new', isnew));
    end loop;
    insert into openings (user_id, booster_id, price, cards) values (p_user, p_booster, case when p_free then 0 else bo.price end, got) returning id into oid;
    update users set xp = xp + xp_gain where id = p_user;
    return json_build_object('opening', oid, 'balance', bal, 'xp', xp_gain, 'cards', got);
  end $$`,

  // ---------------------------------------------------------------- unopened boosters (bought to keep, or the gift of the day)
  `create table if not exists user_packs (
    id bigserial primary key, user_id text not null references users(id), booster_id text not null references boosters(id),
    paid int not null default 0, source text not null, created_at timestamptz not null default now()
  )`,
  `create index if not exists user_packs_user on user_packs(user_id, id)`,
  `drop function if exists free_booster(text, text, int, int)`,
  `create or replace function buy_pack(p_user text, p_booster text) returns json
  language plpgsql as $$
  declare bo boosters%rowtype; bal bigint; pid bigint;
  begin
    select * into bo from boosters where id = p_booster and active;
    if not found then raise exception 'NO_BOOSTER'; end if;
    bal := money(p_user, -bo.price, 'booster', p_booster);
    insert into user_packs (user_id, booster_id, paid, source) values (p_user, p_booster, bo.price, 'shop') returning id into pid;
    return json_build_object('pack', pid, 'balance', bal);
  end $$`,
  // the gift of the day lands in the stock on the first visit of the day (Paris). Days you skip give nothing.
  `create or replace function grant_free(p_user text, p_booster text) returns bigint
  language plpgsql as $$
  declare today date := (now() at time zone 'Europe/Paris')::date; pid bigint;
  begin
    update users set last_free = today where id = p_user and last_free is distinct from today;
    if not found then return null; end if;
    insert into user_packs (user_id, booster_id, paid, source) values (p_user, p_booster, 0, 'gift') returning id into pid;
    return pid;
  end $$`,
  // deleting the row first means a pack can only be opened once, even with two clicks at the same time
  `create or replace function open_pack(p_user text, p_pack bigint, p_xp_booster int, p_xp_new int) returns json
  language plpgsql as $$
  declare pk user_packs%rowtype; r json;
  begin
    delete from user_packs where id = p_pack and user_id = p_user returning * into pk;
    if not found then raise exception 'NO_PACK'; end if;
    r := open_booster(p_user, pk.booster_id, p_xp_booster, p_xp_new, true);
    update openings set price = pk.paid where id = (r->>'opening')::bigint;
    return r;
  end $$`,

  // sell cards back to the bank. All of them must be yours and in the album, or nothing happens.
  `create or replace function quick_sell(p_user text, p_ids bigint[]) returns json
  language plpgsql as $$
  declare n int; want int; total bigint; bal bigint;
  begin
    want := (select count(distinct x) from unnest(p_ids) x);
    if want = 0 then raise exception 'NOTHING'; end if;
    if want > 1000 then raise exception 'TOO_MANY'; end if;
    with s as (
      update copies set state = 'bank', changed_at = now()
      where id = any(p_ids) and owner_id = p_user and state = 'album' returning card_id
    ) select count(*), coalesce(sum(r.sell), 0) into n, total from s join cards k on k.id = s.card_id join rarities r on r.code = k.rarity;
    if n <> want then raise exception 'NOT_YOURS'; end if;
    bal := money(p_user, total, 'quicksell', want || ' carte(s)');
    return json_build_object('sold', n, 'gain', total, 'balance', bal);
  end $$`,

  // daily reward, once per calendar day in Paris; the streak continues if yesterday was claimed
  `create or replace function claim_daily(p_user text, p_table int[], p_xp int) returns json
  language plpgsql as $$
  declare u users%rowtype; today date := (now() at time zone 'Europe/Paris')::date; s int; amount int; bal bigint;
  begin
    select * into u from users where id = p_user for update;
    if not found then raise exception 'NO_USER'; end if;
    if u.last_daily = today then raise exception 'ALREADY'; end if;
    s := case when u.last_daily = today - 1 then u.streak + 1 else 1 end;
    amount := p_table[((s - 1) % array_length(p_table, 1)) + 1];
    update users set last_daily = today, streak = s, xp = xp + p_xp where id = p_user;
    bal := money(p_user, amount, 'daily', today::text);
    return json_build_object('amount', amount, 'streak', s, 'balance', bal);
  end $$`,

  // ---------------------------------------------------------------- rewarded ads
  `create table if not exists ad_views (
    id bigserial primary key, user_id text not null references users(id),
    started_at timestamptz not null default now(), claimed_at timestamptz, reward int,
    day date not null default (now() at time zone 'Europe/Paris')::date
  )`,
  `create index if not exists ad_views_user on ad_views(user_id, day)`,
  // start an ad: refused if the daily cap is reached or the last one was too recent
  `create or replace function ad_start(p_user text, p_per_day int, p_cooldown int) returns json
  language plpgsql as $$
  declare today date := (now() at time zone 'Europe/Paris')::date; n int; last timestamptz; aid bigint;
  begin
    perform 1 from users where id = p_user for update;
    select count(*) into n from ad_views where user_id = p_user and day = today and claimed_at is not null;
    if n >= p_per_day then raise exception 'AD_LIMIT'; end if;
    select max(claimed_at) into last from ad_views where user_id = p_user;
    if last is not null and last > now() - make_interval(secs => p_cooldown) then raise exception 'AD_WAIT'; end if;
    delete from ad_views where user_id = p_user and claimed_at is null;
    insert into ad_views (user_id) values (p_user) returning id into aid;
    return json_build_object('ad', aid);
  end $$`,
  // claim the reward: only once, only after the ad really lasted p_secs seconds
  `create or replace function ad_claim(p_user text, p_ad bigint, p_secs int, p_rewards int[], p_per_day int) returns json
  language plpgsql as $$
  declare today date := (now() at time zone 'Europe/Paris')::date; a ad_views%rowtype; n int; amount int; bal bigint;
  begin
    perform 1 from users where id = p_user for update;
    select * into a from ad_views where id = p_ad and user_id = p_user for update;
    if not found or a.claimed_at is not null then raise exception 'AD_GONE'; end if;
    if a.started_at > now() - make_interval(secs => p_secs) then raise exception 'AD_EARLY'; end if;
    select count(*) into n from ad_views where user_id = p_user and day = today and claimed_at is not null;
    if n >= p_per_day then raise exception 'AD_LIMIT'; end if;
    amount := p_rewards[(n % array_length(p_rewards, 1)) + 1];
    update ad_views set claimed_at = now(), reward = amount, day = today where id = p_ad;
    bal := money(p_user, amount, 'ad', null);
    return json_build_object('amount', amount, 'balance', bal, 'today', n + 1);
  end $$`,

  // sync rules and catalogue from the code: insert or update, never delete (cards that leave are only deactivated)
  `create or replace function seed_rules(p_rar jsonb, p_boo jsonb, p_cards jsonb) returns void
  language plpgsql as $$
  begin
    -- ranks are unique: move them out of the way first
    update rarities set rank = rank + 1000;
    insert into rarities (code, rank, name, sell)
      select x->>'code', (x->>'rank')::int, x->>'name', (x->>'sell')::int from jsonb_array_elements(p_rar) x
      on conflict (code) do update set rank = excluded.rank, name = excluded.name, sell = excluded.sell;
    update boosters set active = false;
    insert into boosters (id, name, price, size, collection, odds, min_rank, sort, active)
      select x->>'id', x->>'name', (x->>'price')::int, (x->>'size')::int, x->>'collection', x->'odds', (x->>'min_rank')::int, (x->>'sort')::int, true
      from jsonb_array_elements(p_boo) x
      on conflict (id) do update set name = excluded.name, price = excluded.price, size = excluded.size, collection = excluded.collection,
        odds = excluded.odds, min_rank = excluded.min_rank, sort = excluded.sort, active = true;
    update cards set active = false;
    insert into cards (id, collection, rarity, name, active)
      select x->>'id', x->>'collection', x->>'rarity', x->>'name', true from jsonb_array_elements(p_cards) x
      on conflict (id) do update set collection = excluded.collection, rarity = excluded.rarity, name = excluded.name, active = true;
  end $$`,
];
