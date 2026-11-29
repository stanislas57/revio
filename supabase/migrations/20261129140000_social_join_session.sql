-- Revio — « Rejoindre » a friend who is studying: the caller starts their OWN session, linked to the friend's.
--
-- * Allowed only on a running, shared, live session (heartbeat < 3 min, D-19) of an accepted friend who shows
--   their live status AND accepts to be joined (new setting, on by default — Revio convention).
-- * Nothing of the host is copied but the timer mode and, for a countdown, the minutes left. Never the subject.
-- * Both sessions are then independent: if one stops, the other goes on. XP is computed by
--   finish_study_session as for any session: nothing new here.

alter table public.user_settings add column allow_join boolean not null default true;

alter table public.study_sessions
  add column joined_from uuid references public.study_sessions (id) on delete set null;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check
    check (kind in ('friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined'));

-- session_joined has no preference of its own: turning « Rejoindre » off is the switch.
create or replace function public._notify(p_user uuid, p_kind text, p_actor uuid, p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed boolean;
begin
  if p_user = p_actor then
    return;
  end if;
  select case p_kind
           when 'friend_request' then coalesce(s.notify_friend_requests, true)
           when 'friend_accepted' then coalesce(s.notify_friend_accepted, true)
           when 'post_comment' then coalesce(s.notify_comments, true)
           when 'post_reaction' then coalesce(s.notify_reactions, true)
           else true
         end
    into allowed
    from (select 1) x left join public.user_settings s on s.user_id = p_user;
  if coalesce(allowed, true) then
    insert into public.notifications (user_id, kind, actor_id, dedupe_key)
      values (p_user, p_kind, p_actor, p_key)
      on conflict (user_id, dedupe_key) do nothing;
  end if;
end;
$$;

-- user_settings is owner-only: this answers one yes/no, and only to an accepted friend.
create or replace function public.accepts_join(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.are_friends((select auth.uid()), p_user)
     and public.shares_live_status(p_user)
     and coalesce((select s.allow_join from public.user_settings s where s.user_id = p_user), true);
$$;

revoke execute on function public.accepts_join(uuid) from public, anon;
grant execute on function public.accepts_join(uuid) to authenticated;

create or replace function public.join_study_session(p_session_id uuid)
returns public.study_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  host public.study_sessions;
  mine public.study_sessions;
  minutes integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into host from public.study_sessions where id = p_session_id;
  -- One single answer for "does not exist" and "not yours to join": nothing can be probed.
  if host.id is null
     or host.user_id = uid
     or host.status <> 'in_progress'
     or host.visibility <> 'friends'
     or host.last_heartbeat_at < now() - interval '3 minutes'
     or not public.accepts_join(host.user_id) then
    raise exception 'this session cannot be joined' using errcode = 'P0002';
  end if;

  minutes := host.planned_minutes;
  if host.mode = 'countdown' then
    minutes := greatest(5, ceil((host.planned_minutes * 60 - public.study_session_seconds(host)) / 60.0)::integer);
  end if;

  -- start_study_session keeps its rules: one running session per person (23505), the caller's default visibility.
  mine := public.start_study_session(host.mode, null, minutes, null);
  update public.study_sessions set joined_from = host.id where id = mine.id returning * into mine;
  perform public._notify(host.user_id, 'session_joined', uid, 'join:' || host.id || ':' || uid);
  return mine;
end;
$$;

revoke execute on function public.join_study_session(uuid) from public, anon;
grant execute on function public.join_study_session(uuid) to authenticated;
