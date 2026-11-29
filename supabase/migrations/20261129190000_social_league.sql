-- Revio — the weekly league beside the feed: this week's ranking between friends, plus last week's XP, to name the
-- caller's tier and count the places gained. No new table: both weeks are read from xp_transactions.
-- Same people and same opt-out as weekly_leaderboard(): the caller and their ACCEPTED friends who take part. XP only.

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
  -- Local wall-clock Mondays, then converted: safe across daylight saving changes.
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
