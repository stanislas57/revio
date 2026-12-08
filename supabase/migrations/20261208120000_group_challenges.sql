-- Revio — challenges between two study groups (Revio convention, no XP).
--
-- * The owner of a group challenges a FRIEND; the friend accepts with one of the groups THEY own (or declines) within
--   48 hours. Nobody can look for groups: groups stay private, and only the two owners choose.
-- * Once accepted, the challenge lasts 7 days. Score of each group = minutes PUBLISHED in the feed during the
--   challenge by its current members, divided by its number of members (an average per member, so that a small group
--   can win). Never a private session, a subject or a grade.
-- * The other group sees only the name, the emoji, the number of members and the average: never a member's name.
-- * One open challenge (waiting or running) per group. Either owner can stop it. The result stays 7 days.
-- Every write goes through a security definer function, like the rest of the groups.

create table public.group_challenges (
  id uuid primary key default gen_random_uuid(),
  challenger_group uuid not null references public.groups (id) on delete cascade,
  -- Null while the invitation waits.
  opponent_group uuid references public.groups (id) on delete cascade,
  -- The friend asked to answer (the owner of the other group, once accepted).
  invited_user uuid not null references public.profiles (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  starts_at timestamptz,
  ends_at timestamptz,
  check (opponent_group is distinct from challenger_group),
  check ((status = 'pending') = (opponent_group is null)),
  check ((status = 'active') = (starts_at is not null and ends_at is not null))
);

create index group_challenges_challenger_idx on public.group_challenges (challenger_group);
create index group_challenges_opponent_idx on public.group_challenges (opponent_group);
create index group_challenges_invited_idx on public.group_challenges (invited_user);

alter table public.group_challenges enable row level security;

create policy "group_challenges: members of both groups and the invited friend read"
  on public.group_challenges for select to authenticated
  using (
    public.my_group_status(challenger_group) = 'member'
    or (opponent_group is not null and public.my_group_status(opponent_group) = 'member')
    or (status = 'pending' and invited_user = (select auth.uid()))
  );

revoke all on public.group_challenges from anon, authenticated;
grant select on public.group_challenges to authenticated;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined', 'group_invite',
    'buddy_request', 'buddy_accepted', 'duel_request', 'duel_finished', 'group_challenge'
  ));

-- A challenge is open while it waits (not expired) or runs (not over).
create or replace function public._group_has_open_challenge(p_group uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_challenges c
    where (c.challenger_group = p_group or c.opponent_group = p_group)
      and ((c.status = 'pending' and c.expires_at > now()) or (c.status = 'active' and c.ends_at > now()))
  );
$$;

revoke execute on function public._group_has_open_challenge(uuid) from public, anon, authenticated;

-- Average published minutes per current member between two instants (0 for an empty group).
create or replace function public._group_challenge_score(p_group uuid, p_from timestamptz, p_to timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    floor(
      (select coalesce(sum(x.duration_minutes), 0) from public.posts x
       join public.group_members m on m.user_id = x.user_id and m.group_id = p_group and m.status = 'member'
       where x.created_at >= p_from and x.created_at < p_to)::numeric
      / nullif((select count(*) from public.group_members m where m.group_id = p_group and m.status = 'member'), 0)
    )::integer,
    0
  );
$$;

revoke execute on function public._group_challenge_score(uuid, timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.challenge_group(p_group uuid, p_friend uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  cid uuid;
begin
  if not exists (select 1 from public.groups g where g.id = p_group and g.owner_id = uid) then
    raise exception 'not the owner' using errcode = 'P0002';
  end if;
  if not public.are_friends(uid, p_friend) then
    raise exception 'cannot challenge this person' using errcode = 'RV005';
  end if;
  -- One at a time per group, so two parallel requests cannot both pass.
  perform 1 from public.groups g where g.id = p_group for update;
  if public._group_has_open_challenge(p_group) then
    raise exception 'a challenge is already open' using errcode = 'RV007';
  end if;
  -- Expired invitations and results older than 7 days are cleared.
  delete from public.group_challenges c
    where (c.challenger_group = p_group or c.opponent_group = p_group)
      and ((c.status = 'pending' and c.expires_at <= now())
        or (c.status = 'active' and c.ends_at <= now() - interval '7 days'));
  insert into public.group_challenges (challenger_group, invited_user, created_by)
    values (p_group, p_friend, uid)
    returning id into cid;
  perform public._notify(p_friend, 'group_challenge', uid, 'challenge:' || cid);
  return cid;
end;
$$;

-- The invited friend accepts with one of the groups they own, or declines (p_group null).
create or replace function public.respond_group_challenge(p_challenge uuid, p_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  c public.group_challenges;
begin
  select * into c from public.group_challenges x
    where x.id = p_challenge and x.invited_user = uid and x.status = 'pending' and x.expires_at > now()
    for update;
  if c.id is null then
    raise exception 'no invitation' using errcode = 'P0002';
  end if;
  delete from public.notifications where user_id = uid and dedupe_key = 'challenge:' || c.id;
  if p_group is null then
    delete from public.group_challenges where id = c.id;
    return;
  end if;
  if not exists (select 1 from public.groups g where g.id = p_group and g.owner_id = uid)
     or p_group = c.challenger_group
     or c.created_by is null or not public.are_friends(uid, c.created_by) then
    raise exception 'cannot accept with this group' using errcode = 'RV005';
  end if;
  perform 1 from public.groups g where g.id = p_group for update;
  if public._group_has_open_challenge(p_group) then
    raise exception 'a challenge is already open' using errcode = 'RV007';
  end if;
  update public.group_challenges
    set opponent_group = p_group, status = 'active', starts_at = now(), ends_at = now() + interval '7 days'
    where id = c.id;
end;
$$;

-- The owner of either group stops the challenge (or withdraws the invitation).
create or replace function public.stop_group_challenge(p_challenge uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.group_challenges c
    where c.id = p_challenge
      and exists (
        select 1 from public.groups g
        where g.owner_id = uid and (g.id = c.challenger_group or g.id = c.opponent_group)
      );
  if not found then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
  delete from public.notifications where kind = 'group_challenge' and dedupe_key = 'challenge:' || p_challenge;
end;
$$;

-- The challenge of one of the caller's groups: waiting, running, or over for less than 7 days. Never a name.
create or replace function public.group_challenge_status(p_group uuid)
returns table (
  id uuid, status text, other_name text, other_emoji text, other_members integer,
  my_score integer, other_score integer, starts_at timestamptz, ends_at timestamptz, expires_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public._require_user();
  if public.my_group_status(p_group) is distinct from 'member' then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  return query
    select c.id,
           case when c.status = 'pending' then 'pending' when c.ends_at > now() then 'active' else 'finished' end,
           o.name, o.emoji,
           (select count(*)::integer from public.group_members m where m.group_id = o.id and m.status = 'member'),
           case when c.status = 'active'
             then public._group_challenge_score(p_group, c.starts_at, least(now(), c.ends_at)) end,
           case when c.status = 'active'
             then public._group_challenge_score(o.id, c.starts_at, least(now(), c.ends_at)) end,
           c.starts_at, c.ends_at, c.expires_at
    from public.group_challenges c
    left join public.groups o
      on o.id = case when c.challenger_group = p_group then c.opponent_group else c.challenger_group end
    where (c.challenger_group = p_group or c.opponent_group = p_group)
      and ((c.status = 'pending' and c.expires_at > now()) or (c.status = 'active' and c.ends_at > now() - interval '7 days'))
    order by c.created_at desc
    limit 1;
end;
$$;

-- Invitations waiting for the caller: the challenging group (name, emoji, size) and who sent it.
create or replace function public.group_challenge_invitations()
returns table (
  id uuid, group_name text, group_emoji text, group_members integer,
  from_id uuid, from_username text, from_display_name text, from_avatar_url text, expires_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  return query
    select c.id, g.name, g.emoji,
           (select count(*)::integer from public.group_members m where m.group_id = g.id and m.status = 'member'),
           p.id, p.username, p.display_name, p.avatar_url, c.expires_at
    from public.group_challenges c
    join public.groups g on g.id = c.challenger_group
    left join public.profiles p on p.id = c.created_by
    where c.invited_user = uid and c.status = 'pending' and c.expires_at > now()
      and (c.created_by is null or not public.is_blocked_with(c.created_by))
    order by c.created_at;
end;
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.challenge_group(uuid, uuid)',
    'public.respond_group_challenge(uuid, uuid)',
    'public.stop_group_challenge(uuid)',
    'public.group_challenge_status(uuid)',
    'public.group_challenge_invitations()'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
