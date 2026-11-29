-- Revio — study buddy (« Série à deux »).
--
-- * Two accepted friends, both consenting: one proposes, the other accepts. At most ONE accepted buddy per person.
-- * The streak counts consecutive local days on which BOTH had a validated day, with the rule of the personal
--   streak (at least 10 minutes of finished sessions, each in their own time zone), from the day the pair was
--   formed. It therefore tells the buddy whether you studied, private sessions included: the proposal says so.
--   Only the number leaves the database: no session, minute or subject.
-- * The next meeting is a time and a short free text chosen by one of the two, visible to the two only.
-- * Ending the friendship (or blocking) ends the pair.

create table public.buddies (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  accepted_at timestamptz,
  meet_at timestamptz,
  meet_label text check (meet_label is null or char_length(meet_label) between 1 and 40),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index buddies_pair_idx
  on public.buddies (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index buddies_addressee_idx on public.buddies (addressee_id);

alter table public.buddies enable row level security;

create policy "buddies: the two people read"
  on public.buddies for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

revoke all on public.buddies from anon, authenticated;
grant select on public.buddies to authenticated;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined', 'group_invite',
    'buddy_request', 'buddy_accepted'
  ));

-- Serialises every change that involves these people (always in the same order), so "one buddy each" holds.
create or replace function public._lock_buddies(p_a uuid, p_b uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('buddy:' || least(p_a, p_b)::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('buddy:' || greatest(p_a, p_b)::text, 0));
end;
$$;

create or replace function public._has_buddy(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.buddies b
    where b.status = 'accepted' and p_user in (b.requester_id, b.addressee_id)
  );
$$;

revoke execute on function public._lock_buddies(uuid, uuid) from public, anon, authenticated;
revoke execute on function public._has_buddy(uuid) from public, anon, authenticated;

create or replace function public.propose_buddy(p_user uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  bid uuid;
begin
  if not public.are_friends(uid, p_user) then
    raise exception 'not a friend' using errcode = 'RV007';
  end if;
  perform public._lock_buddies(uid, p_user);
  if public._has_buddy(uid) then
    raise exception 'you already have a buddy' using errcode = 'RV008';
  end if;
  if exists (select 1 from public.buddies b where b.requester_id = uid and b.status = 'pending') then
    raise exception 'a proposal is already waiting' using errcode = 'RV009';
  end if;
  -- Whether the friend already has a buddy is not told: the proposal simply waits.
  insert into public.buddies (requester_id, addressee_id) values (uid, p_user) returning id into bid;
  perform public._notify(p_user, 'buddy_request', uid, 'buddy:' || bid);
  return bid;
end;
$$;

create or replace function public.respond_buddy(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  b public.buddies;
begin
  select * into b from public.buddies where id = p_id and addressee_id = uid and status = 'pending';
  if b.id is null then
    raise exception 'no proposal' using errcode = 'P0002';
  end if;
  perform public._lock_buddies(uid, b.requester_id);
  if p_accept then
    if public._has_buddy(uid) then
      raise exception 'you already have a buddy' using errcode = 'RV008';
    end if;
    if public._has_buddy(b.requester_id) then
      raise exception 'no longer free' using errcode = 'RV010';
    end if;
    update public.buddies set status = 'accepted', accepted_at = now() where id = b.id;
    -- The proposals these two had sent elsewhere no longer make sense.
    delete from public.buddies x
      where x.status = 'pending' and x.requester_id in (uid, b.requester_id);
    perform public._notify(b.requester_id, 'buddy_accepted', uid, 'buddy_accepted:' || b.id);
  else
    delete from public.buddies where id = b.id;
  end if;
  delete from public.notifications where user_id = uid and dedupe_key = 'buddy:' || b.id;
end;
$$;

-- Withdraw a proposal, refuse it or end the pair: either of the two.
create or replace function public.end_buddy(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.buddies where id = p_id and uid in (requester_id, addressee_id);
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.set_buddy_meeting(p_id uuid, p_at timestamptz, p_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  label text := nullif(btrim(coalesce(p_label, '')), '');
begin
  if p_at is not null and (p_at < now() or p_at > now() + interval '30 days') then
    raise exception 'a meeting is within the next 30 days' using errcode = '22023';
  end if;
  if label ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed' using errcode = 'RV002';
  end if;
  update public.buddies
    set meet_at = p_at, meet_label = case when p_at is null then null else label end
    where id = p_id and status = 'accepted' and uid in (requester_id, addressee_id);
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

-- The local days on which this person's finished sessions add up to 10 minutes (rule of the personal streak).
create or replace function public._validated_days(p_user uuid)
returns setof date
language sql
stable
security definer
set search_path = ''
as $$
  select (o.ended_at at time zone coalesce(
           (select s.timezone from public.user_settings s where s.user_id = p_user), 'Europe/Paris'))::date
  from public.study_sessions o
  where o.user_id = p_user and o.status = 'completed'
  group by 1
  having sum(public.study_session_seconds(o)) >= 600;
$$;

revoke execute on function public._validated_days(uuid) from public, anon, authenticated;

-- The caller's streak with their buddy; no row without an accepted buddy.
create or replace function public.buddy_streak()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  b public.buddies;
  tz text;
  since date;
  shared date[];
  cur date;
  streak integer := 0;
begin
  select * into b from public.buddies
    where status = 'accepted' and uid in (requester_id, addressee_id);
  if b.id is null then
    return null;
  end if;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  since := (b.accepted_at at time zone tz)::date;
  select coalesce(array_agg(d), '{}') into shared from (
    select public._validated_days(b.requester_id) as d
    intersect
    select public._validated_days(b.addressee_id)
  ) both_days
  where d >= since;
  -- Today may still be on its way: the count then starts yesterday.
  cur := (now() at time zone tz)::date;
  if not cur = any (shared) then
    cur := cur - 1;
  end if;
  while cur = any (shared) loop
    streak := streak + 1;
    cur := cur - 1;
  end loop;
  return streak;
end;
$$;

-- No longer friends (removal or block): no longer buddies.
create or replace function public._drop_buddy_with_friendship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.buddies b
    where least(b.requester_id, b.addressee_id) = least(old.requester_id, old.addressee_id)
      and greatest(b.requester_id, b.addressee_id) = greatest(old.requester_id, old.addressee_id);
  return old;
end;
$$;

create trigger friendships_drop_buddy after delete on public.friendships
  for each row execute function public._drop_buddy_with_friendship();

-- A removed proposal takes its notification with it.
create or replace function public._drop_buddy_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications where dedupe_key = 'buddy:' || old.id;
  return old;
end;
$$;

create trigger buddies_drop_notification after delete on public.buddies
  for each row execute function public._drop_buddy_notification();

revoke execute on function public._drop_buddy_with_friendship() from public, anon, authenticated;
revoke execute on function public._drop_buddy_notification() from public, anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.propose_buddy(uuid)',
    'public.respond_buddy(uuid, boolean)',
    'public.end_buddy(uuid)',
    'public.set_buddy_meeting(uuid, timestamptz, text)',
    'public.buddy_streak()'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
