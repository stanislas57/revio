-- Revio — « Ma forêt » replaces « Mon village » (D-69, owner: Charles). XP is still the currency: each tree planted costs
-- XP, and the goal is a forest. Several trees of one species are allowed (the village sold one of each building).
--
-- The village tables and functions of D-65 and D-67 are replaced here, in a NEW migration (the merged ones are never
-- edited). Nothing is lost: any purchase already made is carried over as a tree, with the price that was paid, so the
-- spendable balance does not move.
--
-- The bonus changes too: +1 % of the duration XP of a finished session for every 100 XP planted, at most +25 %. The species
-- are cosmetic: 1,000 XP planted give +10 % whatever the trees are. The bonus is still a line of the XP ledger (now reason
-- 'forest_bonus'), counted for the level, the trophies and the balance, and NOT for the weekly ranking.

create table public.forest_trees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  species text not null check (species in ('fir', 'birch', 'oak', 'maple', 'cherry', 'parasol', 'sequoia', 'golden')),
  -- The price paid, copied at the time of the purchase (the catalogue below may change later).
  cost integer not null check (cost > 0),
  -- Deterministic key, like the XP ledger: 'purchase:<uuid>'. The same click can never be paid twice.
  idempotency_key text not null check (idempotency_key ~ '^purchase:[0-9a-fA-F-]{36}$'),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index forest_trees_user_idx on public.forest_trees (user_id, created_at);

alter table public.forest_trees enable row level security;

create policy "forest_trees: owner only"
  on public.forest_trees for select to authenticated
  using (user_id = (select auth.uid()));

-- No insert, update or delete for the client: only forest_buy() writes.
revoke all on public.forest_trees from anon, authenticated;
grant select on public.forest_trees to authenticated;

-- Carry over what the village had sold (nothing, on a database where the village was never used).
insert into public.forest_trees (user_id, species, cost, idempotency_key, created_at)
  select v.user_id,
         case v.building_id when 'cabin' then 'oak' when 'workshop' then 'cherry' when 'library' then 'parasol' else 'sequoia' end,
         v.cost, v.idempotency_key, v.created_at
  from public.village_purchases v;

-- The village functions read village_purchases: they go before the table does.
drop function public.village_buy(text, text);
drop function public.village_balance();
drop function public.village_price(text);
drop function public.village_my_bonus_pct();
drop function public.village_bonus_pct_for(uuid);
drop function public.village_bonus_pct(text);
drop table public.village_purchases;

-- The catalogue: the SERVER decides the price. Mirrored in src/modules/forest/domain/catalog.ts (a test keeps them in
-- step). Revio convention, editable.
create function public.forest_price(p_species text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_species
    when 'fir' then 40
    when 'birch' then 60
    when 'oak' then 90
    when 'maple' then 120
    when 'cherry' then 150
    when 'parasol' then 200
    when 'sequoia' then 300
    when 'golden' then 500
  end;
$$;

-- XP that can be spent: all the XP ever earned (bonus included) minus what was planted.
create function public.forest_balance()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    coalesce((select sum(x.amount) from public.xp_transactions x where x.user_id = (select auth.uid())), 0)
    - coalesce((select sum(t.cost) from public.forest_trees t where t.user_id = (select auth.uid())), 0)
  )::integer;
$$;

-- The clearing holds 25 trees (5 × 5). Mirrored in domain/catalog.ts.
-- Plants one tree. Atomic: purchases of a person are serialised by an advisory lock, so two clicks (or two tabs) cannot
-- spend the same XP. Answers { outcome, balance } and never raises for an expected case:
--   bought | already (same key, nothing more paid) | insufficient (not enough XP) | full (25 trees) | unknown (species)
create function public.forest_buy(p_species text, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  price integer := public.forest_price(p_species);
  bal integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_key is null or p_key !~ '^purchase:[0-9a-fA-F-]{36}$' then
    raise exception 'invalid purchase key' using errcode = '22023';
  end if;
  if price is null then
    return jsonb_build_object('outcome', 'unknown', 'balance', public.forest_balance());
  end if;

  perform pg_advisory_xact_lock(hashtextextended('forest:' || uid::text, 0));

  if exists (select 1 from public.forest_trees where user_id = uid and idempotency_key = p_key) then
    return jsonb_build_object('outcome', 'already', 'balance', public.forest_balance());
  end if;
  if (select count(*) from public.forest_trees where user_id = uid) >= 25 then
    return jsonb_build_object('outcome', 'full', 'balance', public.forest_balance());
  end if;

  bal := public.forest_balance();
  if bal < price then
    return jsonb_build_object('outcome', 'insufficient', 'balance', bal, 'price', price);
  end if;

  insert into public.forest_trees (user_id, species, cost, idempotency_key) values (uid, p_species, price, p_key);
  return jsonb_build_object('outcome', 'bought', 'balance', bal - price);
end;
$$;

-- The bonus of a person: 1 % per 100 XP planted, never above 25.
create function public.forest_bonus_pct_for(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select least(25, coalesce(sum(t.cost), 0) / 100)::integer from public.forest_trees t where t.user_id = p_user;
$$;

create function public.forest_my_bonus_pct()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select public.forest_bonus_pct_for((select auth.uid()));
$$;

revoke execute on function public.forest_bonus_pct_for(uuid) from public, anon, authenticated;
revoke execute on function public.forest_price(text) from public, anon;
revoke execute on function public.forest_balance() from public, anon;
revoke execute on function public.forest_buy(text, text) from public, anon;
revoke execute on function public.forest_my_bonus_pct() from public, anon;
grant execute on function public.forest_price(text) to authenticated;
grant execute on function public.forest_balance() to authenticated;
grant execute on function public.forest_buy(text, text) to authenticated;
grant execute on function public.forest_my_bonus_pct() to authenticated;

-- The ledger reason is renamed: village_bonus -> forest_bonus (existing lines follow).
alter table public.xp_transactions drop constraint xp_transactions_reason_check;
update public.xp_transactions set reason = 'forest_bonus' where reason = 'village_bonus';
alter table public.xp_transactions add constraint xp_transactions_reason_check check (reason in (
  'study_duration', 'daily_goal', 'streak_milestone', 'planned_session',
  'session_completed', 'streak_bonus', 'challenge', 'adjustment', 'sheet_review', 'forest_bonus'
));

-- finish_study_session: the early-stop rule (D-66), the XP engine unchanged, then the forest bonus, in ONE transaction.
create or replace function public.finish_study_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.study_sessions := public._own_session(p_session_id);
  r jsonb;
  dur integer;
  pct integer;
  bonus integer;
  n integer;
begin
  if s.status = 'in_progress'
     and s.planned_minutes is not null
     and public.study_session_seconds(s) < s.planned_minutes * 60 - 60 then
    update public.study_sessions
      set status = 'abandoned', ended_at = now(), paused_at = null
      where id = s.id;
    return jsonb_build_object('abandoned', true, 'session_id', s.id, 'earned_xp', 0);
  end if;

  r := public._finish_study_session_credit(p_session_id);
  if coalesce((r ->> 'already_finalized')::boolean, true) then
    return r;
  end if;

  select coalesce(sum((b ->> 'xp')::integer), 0) into dur
    from jsonb_array_elements(r -> 'breakdown') b where b ->> 'reason' = 'study_duration';
  pct := public.forest_bonus_pct_for(s.user_id);
  -- Half up, to the whole XP: a small session with a small bonus can round to 0.
  bonus := floor(dur * pct / 100.0 + 0.5)::integer;
  if bonus <= 0 then
    return r;
  end if;

  insert into public.xp_transactions (user_id, amount, reason, idempotency_key, study_session_id)
    values (s.user_id, bonus, 'forest_bonus', 'session-bonus:' || s.id, s.id)
    on conflict (user_id, idempotency_key) do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    return r;
  end if;

  update public.user_stats set total_xp = total_xp + bonus, updated_at = now() where user_id = s.user_id;
  r := jsonb_set(
    r, '{breakdown}',
    (r -> 'breakdown') || jsonb_build_array(jsonb_build_object('reason', 'forest_bonus', 'xp', bonus, 'pct', pct))
  );
  r := r || jsonb_build_object(
    'earned_xp', (r ->> 'earned_xp')::integer + bonus,
    'total_xp', (r ->> 'total_xp')::integer + bonus
  );
  update public.study_sessions set result = r where id = s.id;
  update public.posts set earned_xp = earned_xp + bonus where study_session_id = s.id;
  return r;
end;
$$;

revoke execute on function public.finish_study_session(uuid) from public, anon;
grant execute on function public.finish_study_session(uuid) to authenticated;

-- The weekly ranking ignores the forest bonus.
create or replace function public.weekly_leaderboard()
returns table (
  user_id uuid,
  username text,
  display_name text,
  avatar_url text,
  weekly_xp integer,
  rank integer,
  is_me boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  tz text;
  week_start timestamptz;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not coalesce((select s.show_in_leaderboard from public.user_settings s where s.user_id = uid), true) then
    return;
  end if;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  week_start := date_trunc('week', now() at time zone tz) at time zone tz;

  return query
  with members as (
    select uid as member_id
    union
    select case when f.requester_id = uid then f.addressee_id else f.requester_id end
    from public.friendships f
    where f.status = 'accepted' and uid in (f.requester_id, f.addressee_id)
  ),
  taking_part as (
    select m.member_id
    from members m
    where coalesce((select s.show_in_leaderboard from public.user_settings s where s.user_id = m.member_id), true)
  ),
  scored as (
    select t.member_id,
           greatest(coalesce((
             select sum(x.amount)
             from public.xp_transactions x
             where x.user_id = t.member_id and x.created_at >= week_start and x.reason <> 'forest_bonus'
           ), 0), 0)::integer as xp
    from taking_part t
  )
  select p.id, p.username, p.display_name, p.avatar_url, s.xp,
         (rank() over (order by s.xp desc))::integer,
         p.id = uid
  from scored s
  join public.profiles p on p.id = s.member_id
  order by 6, p.username nulls last;
end;
$$;

revoke execute on function public.weekly_leaderboard() from public, anon;
grant execute on function public.weekly_leaderboard() to authenticated;

create or replace function public.weekly_league()
returns table (
  user_id uuid,
  username text,
  display_name text,
  avatar_url text,
  weekly_xp integer,
  rank integer,
  is_me boolean,
  previous_xp integer,
  previous_rank integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  tz text;
  monday timestamp;
  previous_start timestamptz;
  week_start timestamptz;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  monday := date_trunc('week', now() at time zone tz);
  week_start := monday at time zone tz;
  previous_start := (monday - interval '7 days') at time zone tz;

  return query
  with board as (select * from public.weekly_leaderboard()),
  before as (
    select b.user_id as member_id,
           greatest(coalesce((
             select sum(x.amount) from public.xp_transactions x
             where x.user_id = b.user_id and x.created_at >= previous_start and x.created_at < week_start
               and x.reason <> 'forest_bonus'
           ), 0), 0)::integer as xp
    from board b
  ),
  ranked as (
    select be.member_id, be.xp, (rank() over (order by be.xp desc))::integer as place from before be
  )
  select b.user_id, b.username, b.display_name, b.avatar_url, b.weekly_xp, b.rank, b.is_me, r.xp, r.place
  from board b
  join ranked r on r.member_id = b.user_id
  order by b.rank, b.username nulls last;
end;
$$;

revoke execute on function public.weekly_league() from public, anon;
grant execute on function public.weekly_league() to authenticated;
