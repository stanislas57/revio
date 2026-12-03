-- Revio — « Mon village » (owner: Charles). XP is the currency: a person spends the XP they earned on buildings.
--
-- The spending is NOT written in xp_transactions: levels, trophies and the weekly league all read
-- sum(xp_transactions.amount) (D-65), so a negative row would make a purchase lower the level and the ranking. Instead
-- the balance is DERIVED: balance = XP earned in total (sum of xp_transactions) − sum of the costs of the purchases.
-- Nothing is stored twice, so the balance cannot drift; stopping a session never touches it (nothing is ever debited
-- from xp_transactions).
--
-- Written by the server function below only (security definer). Strictly private: owner only.

create table public.village_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  building_id text not null check (building_id in ('cabin', 'workshop', 'library', 'fountain')),
  -- The price paid, copied at the time of the purchase (the catalogue below may change later).
  cost integer not null check (cost > 0),
  -- Deterministic key, like the XP ledger: 'purchase:<uuid>'. The same click can never be paid twice.
  idempotency_key text not null check (idempotency_key ~ '^purchase:[0-9a-fA-F-]{36}$'),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key),
  -- Phase 1: one of each building.
  unique (user_id, building_id)
);

create index village_purchases_user_idx on public.village_purchases (user_id, created_at);

alter table public.village_purchases enable row level security;

create policy "village_purchases: owner only"
  on public.village_purchases for select to authenticated
  using (user_id = (select auth.uid()));

-- No insert, update or delete for the client: only village_buy() writes.
revoke all on public.village_purchases from anon, authenticated;
grant select on public.village_purchases to authenticated;

-- The catalogue: the SERVER decides the price (a client could otherwise ask for a building at 1 XP).
-- Mirrored in src/modules/village/domain/catalog.ts (a test keeps both in step). Revio convention, editable.
create function public.village_price(p_building text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_building
    when 'cabin' then 90
    when 'workshop' then 150
    when 'library' then 250
    when 'fountain' then 400
  end;
$$;

-- XP that can be spent: all the XP ever earned minus what was already spent. Never below zero in practice (village_buy
-- refuses a purchase that would make it so).
create function public.village_balance()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    coalesce((select sum(x.amount) from public.xp_transactions x where x.user_id = (select auth.uid())), 0)
    - coalesce((select sum(v.cost) from public.village_purchases v where v.user_id = (select auth.uid())), 0)
  )::integer;
$$;

-- Buys one building. Atomic: the person's purchases are serialised by an advisory lock, so two clicks (or two tabs)
-- cannot both spend the same XP. Answers { outcome, balance } and never raises for an expected case:
--   bought | already (same key, nothing more paid) | owned (this building is already built)
--   insufficient (not enough XP, nothing paid) | unknown (not in the catalogue)
create function public.village_buy(p_building text, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  price integer := public.village_price(p_building);
  bal integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or p_key !~ '^purchase:[0-9a-fA-F-]{36}$' then
    raise exception 'invalid purchase key' using errcode = '22023';
  end if;
  if price is null then
    return jsonb_build_object('outcome', 'unknown', 'balance', public.village_balance());
  end if;

  perform pg_advisory_xact_lock(hashtextextended('village:' || uid::text, 0));

  if exists (select 1 from public.village_purchases where user_id = uid and idempotency_key = p_key) then
    return jsonb_build_object('outcome', 'already', 'balance', public.village_balance());
  end if;
  if exists (select 1 from public.village_purchases where user_id = uid and building_id = p_building) then
    return jsonb_build_object('outcome', 'owned', 'balance', public.village_balance());
  end if;

  bal := public.village_balance();
  if bal < price then
    return jsonb_build_object('outcome', 'insufficient', 'balance', bal, 'price', price);
  end if;

  insert into public.village_purchases (user_id, building_id, cost, idempotency_key)
    values (uid, p_building, price, p_key);
  return jsonb_build_object('outcome', 'bought', 'balance', bal - price);
end;
$$;

revoke execute on function public.village_price(text) from public, anon;
revoke execute on function public.village_balance() from public, anon;
revoke execute on function public.village_buy(text, text) from public, anon;
grant execute on function public.village_price(text) to authenticated;
grant execute on function public.village_balance() to authenticated;
grant execute on function public.village_buy(text, text) to authenticated;
