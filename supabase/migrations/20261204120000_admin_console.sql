-- Founders' console (/admin): page views and per-user activity, read through admin-only functions.
-- * `page_views` keeps the path of each page shown and, for signed-in members, their account id. Nothing else:
--   no IP, no browser, no cookie, no visitor identifier. Visitors who are not signed in are counted, not followed.
-- * Only `track_page_view()` writes to it (security definer, open to anon and authenticated): the table has no
--   grant at all, so nobody reads or edits it directly. Admins' own views are not recorded.
-- * Rows older than 13 months are deleted (CNIL guidance for audience measurement).
-- * `admin_*` functions refuse every caller that is not in `public.app_admins` (D-38). They never return grades,
--   subjects, gender or passwords.

create table public.page_views (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  path text not null check (path ~ '^/[A-Za-z0-9/_:.-]{0,199}$'),
  viewed_at timestamptz not null default now()
);

create index page_views_viewed_at_idx on public.page_views (viewed_at desc);
create index page_views_user_viewed_idx on public.page_views (user_id, viewed_at desc) where user_id is not null;

alter table public.page_views enable row level security;
-- Intentionally no policy and no grant: reads go through the admin functions, writes through track_page_view().
revoke all on public.page_views from public, anon, authenticated;

create or replace function public.track_page_view(p_path text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if p_path is null or p_path !~ '^/[A-Za-z0-9/_:.-]{0,199}$' then
    raise exception 'invalid path' using errcode = '22023';
  end if;
  -- The console itself and the founders' own visits are not audience.
  if p_path = '/admin' or p_path like '/admin/%' then
    return;
  end if;
  if uid is not null and exists (select 1 from public.app_admins a where a.user_id = uid) then
    return;
  end if;
  -- A member reloading the same page within 10 seconds counts once.
  if uid is not null and exists (
    select 1 from public.page_views v
    where v.user_id = uid and v.path = p_path and v.viewed_at > now() - interval '10 seconds'
  ) then
    return;
  end if;

  insert into public.page_views (user_id, path) values (uid, p_path);

  -- Retention: about one call in a hundred removes what is older than 13 months.
  if random() < 0.01 then
    delete from public.page_views where viewed_at < now() - interval '13 months';
  end if;
end;
$$;

-- Views per day (Paris days) over the last p_days days, today included, days without views included.
create or replace function public.admin_traffic(p_days integer default 30)
returns table (day date, views integer, member_views integer, visitor_views integer, active_members integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 400 then
    raise exception 'invalid range' using errcode = '22023';
  end if;

  return query
    with days as (
      select generate_series(
        (now() at time zone 'Europe/Paris')::date - (p_days - 1),
        (now() at time zone 'Europe/Paris')::date,
        interval '1 day'
      )::date as d
    ),
    v as (
      select (pv.viewed_at at time zone 'Europe/Paris')::date as d, pv.user_id
      from public.page_views pv
      where pv.viewed_at >= (((now() at time zone 'Europe/Paris')::date - (p_days - 1))::timestamp at time zone 'Europe/Paris')
    )
    select
      days.d,
      count(v.d)::integer,
      count(v.user_id)::integer,
      (count(v.d) - count(v.user_id))::integer,
      count(distinct v.user_id)::integer
    from days
    left join v on v.d = days.d
    group by days.d
    order by days.d;
end;
$$;

-- Most viewed pages over the last p_days days.
create or replace function public.admin_top_pages(p_days integer default 30, p_limit integer default 20)
returns table (path text, views integer, member_views integer, members integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_days is null or p_days not between 1 and 400 or p_limit is null or p_limit not between 1 and 200 then
    raise exception 'invalid range' using errcode = '22023';
  end if;

  return query
    select pv.path, count(*)::integer, count(pv.user_id)::integer, count(distinct pv.user_id)::integer
    from public.page_views pv
    where pv.viewed_at >= now() - make_interval(days => p_days)
    group by pv.path
    order by count(*) desc, pv.path
    limit p_limit;
end;
$$;

-- One row per account: game data (XP, streak, study time) and activity. No grades, subjects or gender.
create or replace function public.admin_user_stats()
returns table (
  id uuid,
  email text,
  username text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  total_xp integer,
  current_streak integer,
  record_streak integer,
  total_study_seconds bigint,
  completed_sessions integer,
  last_seen_at timestamptz,
  views_30d integer,
  is_admin boolean
)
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
    select
      u.id,
      u.email::text,
      p.username,
      p.display_name,
      u.created_at,
      u.last_sign_in_at,
      coalesce(st.total_xp, 0),
      coalesce(st.current_streak, 0),
      coalesce(st.record_streak, 0),
      coalesce(st.total_study_seconds, 0)::bigint,
      (select count(*)::integer from public.study_sessions s where s.user_id = u.id and s.status = 'completed'),
      (select max(v.viewed_at) from public.page_views v where v.user_id = u.id),
      (select count(*)::integer from public.page_views v
         where v.user_id = u.id and v.viewed_at >= now() - interval '30 days'),
      exists (select 1 from public.app_admins a where a.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.user_stats st on st.user_id = u.id
    order by coalesce(st.total_xp, 0) desc, u.created_at desc;
end;
$$;

-- Latest events across the site: sign-ups, finished study sessions, XP gains. Never the subject of a session.
create or replace function public.admin_recent_activity(p_limit integer default 50)
returns table (occurred_at timestamptz, kind text, user_id uuid, username text, minutes integer, xp integer, reason text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 200 then
    raise exception 'invalid range' using errcode = '22023';
  end if;

  return query
    select e.occurred_at, e.kind, e.user_id, p.username, e.minutes, e.xp, e.reason
    from (
      (select u.created_at as occurred_at, 'signup'::text as kind, u.id as user_id,
              null::integer as minutes, null::integer as xp, null::text as reason
       from auth.users u order by u.created_at desc limit p_limit)
      union all
      (select s.ended_at, 'session', s.user_id,
              (extract(epoch from (s.ended_at - s.started_at)) / 60)::integer, null, null
       from public.study_sessions s
       where s.status = 'completed'
       order by s.ended_at desc limit p_limit)
      union all
      (select x.created_at, 'xp', x.user_id, null, x.amount, x.reason
       from public.xp_transactions x order by x.created_at desc limit p_limit)
    ) e
    left join public.profiles p on p.id = e.user_id
    order by e.occurred_at desc
    limit p_limit;
end;
$$;

-- The latest pages shown to one member (newest first), for their detail page.
create or replace function public.admin_user_page_views(p_user uuid, p_limit integer default 200)
returns table (path text, viewed_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 1000 then
    raise exception 'invalid range' using errcode = '22023';
  end if;

  return query
    select v.path, v.viewed_at
    from public.page_views v
    where v.user_id = p_user
    order by v.viewed_at desc
    limit p_limit;
end;
$$;

revoke all on function public.track_page_view(text) from public;
revoke all on function public.admin_traffic(integer) from public, anon;
revoke all on function public.admin_top_pages(integer, integer) from public, anon;
revoke all on function public.admin_user_stats() from public, anon;
revoke all on function public.admin_recent_activity(integer) from public, anon;
revoke all on function public.admin_user_page_views(uuid, integer) from public, anon;
grant execute on function public.track_page_view(text) to anon, authenticated;
grant execute on function public.admin_traffic(integer) to authenticated;
grant execute on function public.admin_top_pages(integer, integer) to authenticated;
grant execute on function public.admin_user_stats() to authenticated;
grant execute on function public.admin_recent_activity(integer) to authenticated;
grant execute on function public.admin_user_page_views(uuid, integer) to authenticated;
