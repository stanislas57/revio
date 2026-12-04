-- Founders' console: correcting a member's XP (D-84).
-- * `admin_adjust_xp()` is the only way: security definer, refuses every non-admin. It appends an 'adjustment' line to
--   the XP ledger (nothing is edited or deleted) and recomputes user_stats.total_xp from the ledger.
-- * Every correction is logged in `admin_xp_adjustments` (who, whom, how much, why). The table has no grant: it is
--   read through `admin_user_xp_adjustments()`.
-- * A correction changes the total and the level, NOT the weekly ranking or league (like the old forest bonus).
--   Trophies already unlocked stay.

create table public.admin_xp_adjustments (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  admin_id uuid references auth.users (id) on delete set null,
  amount integer not null,
  total_before integer not null,
  total_after integer not null,
  note text not null default '' check (char_length(note) <= 200),
  idempotency_key text not null unique check (idempotency_key ~ '^admin:[0-9a-fA-F-]{36}$'),
  created_at timestamptz not null default now()
);

create index admin_xp_adjustments_user_idx on public.admin_xp_adjustments (user_id, created_at desc);

alter table public.admin_xp_adjustments enable row level security;
revoke all on public.admin_xp_adjustments from public, anon, authenticated;

-- p_mode 'add' : p_value is added (negative to remove). p_mode 'set' : p_value is the new total.
-- Answers { outcome, total }: adjusted | already (same key) | unchanged | negative (total would go below 0)
-- | too_large (more than 10000 XP in one correction) | unknown_user.
create or replace function public.admin_adjust_xp(
  p_user uuid, p_mode text, p_value integer, p_note text, p_key text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  before_total bigint;
  delta bigint;
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_mode is null or p_mode not in ('add', 'set') or p_value is null
     or p_key is null or p_key !~ '^admin:[0-9a-fA-F-]{36}$'
     or char_length(coalesce(p_note, '')) > 200 then
    raise exception 'invalid adjustment' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    return jsonb_build_object('outcome', 'unknown_user', 'total', 0);
  end if;

  perform pg_advisory_xact_lock(hashtextextended('xp-admin:' || p_user::text, 0));

  select coalesce(sum(x.amount), 0) into before_total from public.xp_transactions x where x.user_id = p_user;

  if exists (select 1 from public.admin_xp_adjustments a where a.idempotency_key = p_key) then
    return jsonb_build_object('outcome', 'already', 'total', before_total);
  end if;

  delta := case when p_mode = 'set' then p_value - before_total else p_value end;
  if delta = 0 then
    return jsonb_build_object('outcome', 'unchanged', 'total', before_total);
  end if;
  if before_total + delta < 0 then
    return jsonb_build_object('outcome', 'negative', 'total', before_total);
  end if;
  if abs(delta) > 10000 then
    return jsonb_build_object('outcome', 'too_large', 'total', before_total);
  end if;

  insert into public.xp_transactions (user_id, amount, reason, idempotency_key)
    values (p_user, delta, 'adjustment', p_key);
  insert into public.admin_xp_adjustments (user_id, admin_id, amount, total_before, total_after, note, idempotency_key)
    values (p_user, (select auth.uid()), delta, before_total, before_total + delta, btrim(coalesce(p_note, '')), p_key);
  insert into public.user_stats as u (user_id, total_xp) values (p_user, before_total + delta)
    on conflict (user_id) do update set total_xp = excluded.total_xp, updated_at = now();

  return jsonb_build_object('outcome', 'adjusted', 'total', before_total + delta);
end;
$$;

create or replace function public.admin_user_xp_adjustments(p_user uuid)
returns table (created_at timestamptz, amount integer, total_before integer, total_after integer, note text, admin_username text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select a.created_at, a.amount, a.total_before, a.total_after, a.note, p.username
    from public.admin_xp_adjustments a
    left join public.profiles p on p.id = a.admin_id
    where a.user_id = p_user
    order by a.created_at desc, a.id desc
    limit 100;
end;
$$;

revoke all on function public.admin_adjust_xp(uuid, text, integer, text, text) from public, anon;
revoke all on function public.admin_user_xp_adjustments(uuid) from public, anon;
grant execute on function public.admin_adjust_xp(uuid, text, integer, text, text) to authenticated;
grant execute on function public.admin_user_xp_adjustments(uuid) to authenticated;

-- Weekly ranking and league: unchanged, except that corrections are ignored.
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
             where x.user_id = t.member_id and x.created_at >= week_start and x.reason not in ('forest_bonus', 'adjustment')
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
               and x.reason not in ('forest_bonus', 'adjustment')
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
