-- The buddy duo of the phone mockup (D-95).
-- 1. « Encourager » with one of four emojis: the notification keeps which one (no free text: people may be minors).
-- 2. « Défi du jour à deux »: each one's minutes of finished sessions today, capped at the 25 minutes of the challenge.
--    Only the two buddies see it, and only up to 25: no more is told than « done » or how far from it.

alter table public.notifications
  add column cheer text check (cheer is null or cheer in ('💪', '🔥', '👏', '🌱'));

drop function if exists public.cheer_buddy();

create or replace function public.cheer_buddy(p_emoji text default '💪')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  b public.buddies;
  partner uuid;
  tz text;
  dedupe text;
begin
  if p_emoji is null or p_emoji not in ('💪', '🔥', '👏', '🌱') then
    raise exception 'unknown cheer' using errcode = '22023';
  end if;
  select * into b from public.buddies
    where status = 'accepted' and uid in (requester_id, addressee_id);
  if b.id is null then
    raise exception 'no buddy' using errcode = 'P0002';
  end if;
  partner := case when b.requester_id = uid then b.addressee_id else b.requester_id end;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  dedupe := 'cheer:' || b.id || ':' || uid || ':' || (now() at time zone tz)::date;
  if exists (select 1 from public.notifications n where n.user_id = partner and n.dedupe_key = dedupe) then
    return false;
  end if;
  perform public._notify(partner, 'buddy_cheer', uid, dedupe);
  update public.notifications set cheer = p_emoji where user_id = partner and dedupe_key = dedupe;
  return true;
end;
$$;

revoke execute on function public.cheer_buddy(text) from public, anon;
grant execute on function public.cheer_buddy(text) to authenticated;

-- Minutes of finished sessions of one person on a day of the caller's calendar.
create or replace function public._minutes_on(p_user uuid, p_day date, p_tz text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(public.study_session_seconds(o)), 0)::integer / 60
  from public.study_sessions o
  where o.user_id = p_user and o.status = 'completed'
    and (o.ended_at at time zone p_tz)::date = p_day;
$$;

revoke execute on function public._minutes_on(uuid, date, text) from public, anon, authenticated;

-- The challenge of the day for the caller and their buddy; no row without an accepted buddy.
create or replace function public.buddy_today()
returns table (mine integer, partner integer, goal integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  b public.buddies;
  other uuid;
  tz text;
  today date;
begin
  select * into b from public.buddies
    where status = 'accepted' and uid in (requester_id, addressee_id);
  if b.id is null then
    return;
  end if;
  other := case when b.requester_id = uid then b.addressee_id else b.requester_id end;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  today := (now() at time zone tz)::date;
  return query select
    least(public._minutes_on(uid, today, tz), 25),
    least(public._minutes_on(other, today, tz), 25),
    25;
end;
$$;

revoke execute on function public.buddy_today() from public, anon;
grant execute on function public.buddy_today() to authenticated;
