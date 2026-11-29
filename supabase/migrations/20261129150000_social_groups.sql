-- Revio — study groups with a shared weekly goal (« Prépa bac SES »).
--
-- * Entry only by invitation from a member who is your friend, and only once YOU accept. Members who are not
--   friends with each other see each other's username in the group: accepting is the consent.
-- * The progress bar adds only what each member already PUBLISHED in the feed this week (posts): never a private
--   session, a subject or a grade.
-- * Every write goes through a security definer function. Limits (Revio convention): 8 people per group, pending
--   invitations included, and 5 groups per person.

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) >= 3 and char_length(name) <= 40),
  -- Null only for the instant between the owner leaving and the hand-over (trigger below).
  owner_id uuid references public.profiles (id) on delete set null,
  weekly_goal_minutes integer not null default 600 check (weekly_goal_minutes between 60 and 6000),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('invited', 'member')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  primary key (group_id, user_id)
);

create index group_members_user_idx on public.group_members (user_id);

-- 'member', 'invited' or null, for the CALLER only (used by the policies without recursion).
create or replace function public.my_group_status(p_group uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.status from public.group_members m where m.group_id = p_group and m.user_id = (select auth.uid());
$$;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "groups: members and invited people read"
  on public.groups for select to authenticated
  using (public.my_group_status(id) is not null);

create policy "group_members: my row, or the rows of my groups"
  on public.group_members for select to authenticated
  using (user_id = (select auth.uid()) or public.my_group_status(group_id) = 'member');

revoke all on public.groups, public.group_members from anon, authenticated;
grant select on public.groups, public.group_members to authenticated;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined', 'group_invite'
  ));

create or replace function public._require_user()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

revoke execute on function public._require_user() from public, anon, authenticated;

create or replace function public._check_group_limit(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One at a time per person, so two parallel requests cannot both pass the count.
  perform pg_advisory_xact_lock(hashtextextended('groups:' || p_user::text, 0));
  if (select count(*) from public.group_members m where m.user_id = p_user and m.status = 'member') >= 5 then
    raise exception 'too many groups' using errcode = 'RV004';
  end if;
end;
$$;

revoke execute on function public._check_group_limit(uuid) from public, anon, authenticated;

create or replace function public.create_group(p_name text, p_weekly_goal_minutes integer default 600)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  gid uuid;
begin
  perform public._check_group_limit(uid);
  if p_name ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed' using errcode = 'RV002';
  end if;
  insert into public.groups (name, owner_id, weekly_goal_minutes)
    values (btrim(p_name), uid, p_weekly_goal_minutes)
    returning id into gid;
  insert into public.group_members (group_id, user_id, status, joined_at) values (gid, uid, 'member', now());
  return gid;
end;
$$;

create or replace function public.invite_to_group(p_group uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  n integer;
begin
  if public.my_group_status(p_group) is distinct from 'member' then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  -- A friend of the caller, with no block between them and anybody already in the group. One neutral answer.
  if not public.are_friends(uid, p_user) or exists (
    select 1 from public.group_members m
    join public.user_blocks b
      on (b.user_id = m.user_id and b.blocked_id = p_user) or (b.user_id = p_user and b.blocked_id = m.user_id)
    where m.group_id = p_group
  ) then
    raise exception 'cannot invite this person' using errcode = 'RV005';
  end if;
  -- Serialise invitations to one group, so that the size limit holds.
  perform 1 from public.groups g where g.id = p_group for update;
  if (select count(*) from public.group_members m where m.group_id = p_group) >= 8 then
    raise exception 'group is full' using errcode = 'RV006';
  end if;
  insert into public.group_members (group_id, user_id, status, invited_by)
    values (p_group, p_user, 'invited', uid)
    on conflict (group_id, user_id) do nothing;
  get diagnostics n = row_count;
  if n > 0 then
    perform public._notify(p_user, 'group_invite', uid, 'group:' || p_group || ':' || p_user);
  end if;
end;
$$;

create or replace function public.respond_group_invite(p_group uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  if public.my_group_status(p_group) is distinct from 'invited' then
    raise exception 'no invitation' using errcode = 'P0002';
  end if;
  if p_accept then
    perform public._check_group_limit(uid);
    update public.group_members set status = 'member', joined_at = now()
      where group_id = p_group and user_id = uid;
  else
    delete from public.group_members where group_id = p_group and user_id = uid;
  end if;
  delete from public.notifications where user_id = uid and dedupe_key = 'group:' || p_group || ':' || uid;
end;
$$;

create or replace function public.leave_group(p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.group_members where group_id = p_group and user_id = uid and status = 'member';
  if not found then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
end;
$$;

-- The owner removes a member or withdraws an invitation.
create or replace function public.remove_group_member(p_group uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  if p_user = uid or not exists (select 1 from public.groups g where g.id = p_group and g.owner_id = uid) then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
  delete from public.group_members where group_id = p_group and user_id = p_user;
  delete from public.notifications where user_id = p_user and dedupe_key = 'group:' || p_group || ':' || p_user;
end;
$$;

create or replace function public.delete_group(p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.groups where id = p_group and owner_id = uid;
  if not found then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
  delete from public.notifications where kind = 'group_invite' and dedupe_key like 'group:' || p_group || ':%';
end;
$$;

-- Whatever removes a member (leaving, removal, account deletion): an empty group disappears, and a group whose
-- owner is gone goes to its oldest member.
create or replace function public._after_group_member_removed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.group_members m where m.group_id = old.group_id and m.status = 'member'
  ) then
    delete from public.groups where id = old.group_id;
  else
    update public.groups g
      set owner_id = (
        select m.user_id from public.group_members m
        where m.group_id = g.id and m.status = 'member'
        order by m.joined_at, m.user_id limit 1
      )
      where g.id = old.group_id and (g.owner_id is null or g.owner_id = old.user_id);
  end if;
  return old;
end;
$$;

revoke execute on function public._after_group_member_removed() from public, anon, authenticated;

create trigger group_members_removed after delete on public.group_members
  for each row execute function public._after_group_member_removed();

-- A block withdraws the pending invitations between the two people.
create or replace function public._drop_blocked_invitations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.group_members m
    where m.status = 'invited'
      and ((m.user_id = new.user_id and m.invited_by = new.blocked_id)
        or (m.user_id = new.blocked_id and m.invited_by = new.user_id));
  return new;
end;
$$;

revoke execute on function public._drop_blocked_invitations() from public, anon, authenticated;

create trigger user_blocks_drop_invitations after insert on public.user_blocks
  for each row execute function public._drop_blocked_invitations();

-- This week's published minutes of each member (week of the CALLER's time zone, as the leaderboard).
-- People blocked with the caller are left out.
create or replace function public.group_week_progress(p_group uuid)
returns table (
  user_id uuid, username text, display_name text, avatar_url text, minutes integer, is_me boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  tz text;
  week_start timestamptz;
begin
  if public.my_group_status(p_group) is distinct from 'member' then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  week_start := date_trunc('week', now() at time zone tz) at time zone tz;
  return query
    select p.id, p.username, p.display_name, p.avatar_url,
           coalesce((
             select sum(x.duration_minutes) from public.posts x
             where x.user_id = p.id and x.created_at >= week_start
           ), 0)::integer,
           p.id = uid
    from public.group_members m
    join public.profiles p on p.id = m.user_id
    where m.group_id = p_group and m.status = 'member' and not public.is_blocked_with(m.user_id)
    order by 5 desc, p.username nulls last;
end;
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.my_group_status(uuid)',
    'public.create_group(text, integer)',
    'public.invite_to_group(uuid, uuid)',
    'public.respond_group_invite(uuid, boolean)',
    'public.leave_group(uuid)',
    'public.remove_group_member(uuid, uuid)',
    'public.delete_group(uuid)',
    'public.group_week_progress(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
