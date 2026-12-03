-- Revio — the village pays a bonus (D-67, owner: Charles). Every building that is built adds a percentage to the XP of
-- DURATION of each session that is finished: cabin +3 %, workshop +5 %, library +7 %, fountain +10 %, at most +25 % in all.
-- The bonus comes ONLY from a finished session: nothing is produced while away, nothing is credited for an abandoned one.
--
-- Single source of truth: these functions. Mirrored in src/modules/village/domain/bonus.ts (a test keeps them in step).
-- No new table: the bonus is one more line of the XP ledger (reason 'village_bonus', key 'session-bonus:<uuid>', so a
-- session can never pay it twice). It counts for the level, the trophies and the spendable balance, but NOT for the weekly
-- ranking (two functions below ignore it): the ranking compares the revision done, not the size of the village.

alter table public.xp_transactions
  drop constraint xp_transactions_reason_check,
  add constraint xp_transactions_reason_check check (reason in (
    'study_duration', 'daily_goal', 'streak_milestone', 'planned_session',
    'session_completed', 'streak_bonus', 'challenge', 'adjustment', 'sheet_review', 'village_bonus'
  ));

create function public.village_bonus_pct(p_building text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_building
    when 'cabin' then 3
    when 'workshop' then 5
    when 'library' then 7
    when 'fountain' then 10
  end;
$$;

-- The total bonus of a person: the sum of their buildings, never above the cap (25).
create function public.village_bonus_pct_for(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select least(25, coalesce(sum(public.village_bonus_pct(v.building_id)), 0))::integer
  from public.village_purchases v where v.user_id = p_user;
$$;

revoke execute on function public.village_bonus_pct_for(uuid) from public, anon, authenticated;

-- What the screens show for the signed-in person (the session screen adds it to « XP en jeu »).
create function public.village_my_bonus_pct()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select public.village_bonus_pct_for((select auth.uid()));
$$;

revoke execute on function public.village_bonus_pct(text) from public, anon;
revoke execute on function public.village_my_bonus_pct() from public, anon;
grant execute on function public.village_bonus_pct(text) to authenticated;
grant execute on function public.village_my_bonus_pct() to authenticated;

-- finish_study_session (see D-66): the early-stop rule, the XP engine unchanged, then the village bonus. All in ONE
-- transaction: if anything fails, nothing is credited. A second call returns the stored summary (bonus included).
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
  -- Already finished before: the stored summary already holds its bonus, nothing more to do.
  if coalesce((r ->> 'already_finalized')::boolean, true) then
    return r;
  end if;

  select coalesce(sum((b ->> 'xp')::integer), 0) into dur
    from jsonb_array_elements(r -> 'breakdown') b where b ->> 'reason' = 'study_duration';
  pct := public.village_bonus_pct_for(s.user_id);
  -- Half up, to the whole XP: a small session with a small bonus can round to 0.
  bonus := floor(dur * pct / 100.0 + 0.5)::integer;
  if bonus <= 0 then
    return r;
  end if;

  insert into public.xp_transactions (user_id, amount, reason, idempotency_key, study_session_id)
    values (s.user_id, bonus, 'village_bonus', 'session-bonus:' || s.id, s.id)
    on conflict (user_id, idempotency_key) do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    return r;
  end if;

  update public.user_stats set total_xp = total_xp + bonus, updated_at = now() where user_id = s.user_id;
  r := jsonb_set(
    r, '{breakdown}',
    (r -> 'breakdown') || jsonb_build_array(jsonb_build_object('reason', 'village_bonus', 'xp', bonus, 'pct', pct))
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

-- The weekly ranking ignores the village bonus. Same two functions as before, one more condition on the XP they add up.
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
             where x.user_id = t.member_id and x.created_at >= week_start and x.reason <> 'village_bonus'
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
               and x.reason <> 'village_bonus'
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
