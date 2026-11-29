-- Revio — « Duel express »: two friends answer the same 5 multiple-choice questions, each when they want.
--
-- * Questions come from a shared sheet that BOTH can read: the card's question, its answer, and 3 other answers of
--   the same sheet as wrong choices. The sheet therefore needs 5 cards and 4 different answers at least.
-- * The right choice never leaves the database before the player answered, and the database counts the points.
--   Both can read the sheet itself, so a duel is a game between friends, not an exam: it grants NO XP.
-- * The other score is shown only once the caller has finished. A duel expires after 48 hours (Revio
--   convention). Ending the friendship deletes the duels between the two; deleting the sheet deletes its duels.

create table public.duels (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references public.profiles (id) on delete cascade,
  opponent_id uuid not null references public.profiles (id) on delete cascade,
  sheet_id uuid not null references public.study_sheets (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '48 hours',
  finished_at timestamptz,
  check (challenger_id <> opponent_id)
);

create index duels_challenger_idx on public.duels (challenger_id, created_at desc);
create index duels_opponent_idx on public.duels (opponent_id, created_at desc);

create table public.duel_rounds (
  duel_id uuid not null references public.duels (id) on delete cascade,
  position integer not null check (position between 1 and 5),
  question text not null,
  choices text[] not null check (cardinality(choices) = 4),
  correct integer not null check (correct between 0 and 3),
  primary key (duel_id, position)
);

create table public.duel_answers (
  duel_id uuid not null references public.duels (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  position integer not null check (position between 1 and 5),
  choice integer not null check (choice between 0 and 3),
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (duel_id, user_id, position)
);

alter table public.duels enable row level security;
alter table public.duel_rounds enable row level security;
alter table public.duel_answers enable row level security;

create policy "duels: the two players read"
  on public.duels for select to authenticated
  using ((select auth.uid()) in (challenger_id, opponent_id));

-- Rounds hold the right answers: no policy and no grant, only the functions below read them.
revoke all on public.duels, public.duel_rounds, public.duel_answers from anon, authenticated;
grant select on public.duels to authenticated;
-- A player may read their OWN answers (data export).
create policy "duel_answers: own rows"
  on public.duel_answers for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.duel_answers to authenticated;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined', 'group_invite',
    'buddy_request', 'buddy_accepted', 'duel_request', 'duel_finished'
  ));

create or replace function public.create_duel(p_opponent uuid, p_sheet uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  s public.study_sheets;
  did uuid;
begin
  if not public.are_friends(uid, p_opponent) then
    raise exception 'not a friend' using errcode = 'RV007';
  end if;
  select * into s from public.study_sheets where id = p_sheet;
  if s.id is null or not public._can_read_sheet(p_sheet) then
    raise exception 'sheet not found' using errcode = 'P0002';
  end if;
  -- The opponent must be able to read it too. One neutral answer whatever the reason.
  if s.owner_id <> p_opponent and (
    s.hidden_at is not null
    or not exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = p_opponent and f.addressee_id = s.owner_id)
          or (f.addressee_id = p_opponent and f.requester_id = s.owner_id))
    )
    or exists (select 1 from public.sheet_reports r where r.sheet_id = p_sheet and r.user_id = p_opponent)
  ) then
    raise exception 'the opponent cannot read this sheet' using errcode = 'RV012';
  end if;
  if s.card_count < 5
     or (select count(distinct c.back) from public.sheet_cards c where c.sheet_id = p_sheet) < 4 then
    raise exception 'sheet too small for a duel' using errcode = 'RV013';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('duels:' || uid::text, 0));
  if exists (
    select 1 from public.duels d
    where d.finished_at is null and d.expires_at > now()
      and least(d.challenger_id, d.opponent_id) = least(uid, p_opponent)
      and greatest(d.challenger_id, d.opponent_id) = greatest(uid, p_opponent)
  ) then
    raise exception 'a duel is already open between you' using errcode = 'RV014';
  end if;
  if (
    select count(*) from public.duels d
    where d.challenger_id = uid and d.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'too many duels today' using errcode = 'RV003';
  end if;

  insert into public.duels (challenger_id, opponent_id, sheet_id) values (uid, p_opponent, p_sheet)
    returning id into did;

  with picked as (
    select c.front, c.back, row_number() over (order by random()) as pos
    from public.sheet_cards c where c.sheet_id = p_sheet
  ),
  rounds as (
    select p.pos, p.front, p.back,
      (select array_agg(w.back) from (
         select d.back from (
           select distinct c.back from public.sheet_cards c where c.sheet_id = p_sheet and c.back <> p.back
         ) d order by random() limit 3
       ) w) as wrong,
      floor(random() * 4)::integer as correct
    from picked p where p.pos <= 5
  )
  insert into public.duel_rounds (duel_id, position, question, choices, correct)
    select did, r.pos::integer, r.front,
           r.wrong[1:r.correct] || r.back || r.wrong[r.correct + 1:3], r.correct
    from rounds r;

  perform public._notify(p_opponent, 'duel_request', uid, 'duel:' || did);
  return did;
end;
$$;

-- The duel, if the caller may still play it.
create or replace function public._playable_duel(p_duel uuid)
returns public.duels
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  d public.duels;
begin
  select * into d from public.duels where id = p_duel and uid in (challenger_id, opponent_id) for update;
  if d.id is null or not public._can_read_sheet(d.sheet_id) then
    raise exception 'duel not found' using errcode = 'P0002';
  end if;
  if d.expires_at <= now() then
    raise exception 'duel expired' using errcode = '55000';
  end if;
  return d;
end;
$$;

-- The caller's next question, without the right choice; no row once the 5 are answered.
create or replace function public.duel_question(p_duel uuid)
returns table ("position" integer, question text, choices text[])
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.duels := public._playable_duel(p_duel);
begin
  return query
    select r.position, r.question, r.choices
    from public.duel_rounds r
    where r.duel_id = d.id and not exists (
      select 1 from public.duel_answers a
      where a.duel_id = d.id and a.user_id = (select auth.uid()) and a.position = r.position
    )
    order by r.position
    limit 1;
end;
$$;

-- Answers the caller's next question. Returns whether it was right.
create or replace function public.answer_duel(p_duel uuid, p_position integer, p_choice integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.duels := public._playable_duel(p_duel);
  uid uuid := (select auth.uid());
  expected integer;
  good boolean;
begin
  select count(*)::integer + 1 into expected from public.duel_answers a where a.duel_id = d.id and a.user_id = uid;
  if p_position is distinct from expected or expected > 5 or p_choice is null or p_choice not between 0 and 3 then
    raise exception 'not your next question' using errcode = '55000';
  end if;
  select r.correct = p_choice into good from public.duel_rounds r where r.duel_id = d.id and r.position = p_position;
  insert into public.duel_answers (duel_id, user_id, position, choice, is_correct)
    values (d.id, uid, p_position, p_choice, good);
  if (select count(*) from public.duel_answers a where a.duel_id = d.id) = 10 then
    update public.duels set finished_at = now() where id = d.id;
    perform public._notify(
      case when uid = d.challenger_id then d.opponent_id else d.challenger_id end,
      'duel_finished', uid, 'duel_finished:' || d.id);
  end if;
  return good;
end;
$$;

-- The caller's last 20 duels. The other score stays null until the caller has answered everything.
create or replace function public.my_duels()
returns table (
  id uuid, sheet_id uuid, sheet_title text, subject_label text, other_id uuid, i_challenged boolean,
  my_answered integer, my_score integer, other_answered integer, other_score integer,
  created_at timestamptz, expires_at timestamptz, finished_at timestamptz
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
    select d.id, d.sheet_id,
           case when public._can_read_sheet(d.sheet_id) then s.title end,
           case when public._can_read_sheet(d.sheet_id) then s.subject_label end,
           o.other, d.challenger_id = uid,
           mine.n, mine.score, theirs.n,
           case when mine.n = 5 then theirs.score end,
           d.created_at, d.expires_at, d.finished_at
    from public.duels d
    join public.study_sheets s on s.id = d.sheet_id
    cross join lateral (
      select case when d.challenger_id = uid then d.opponent_id else d.challenger_id end as other
    ) o
    cross join lateral (
      select count(*)::integer n, count(*) filter (where a.is_correct)::integer score
      from public.duel_answers a where a.duel_id = d.id and a.user_id = uid
    ) mine
    cross join lateral (
      select count(*)::integer n, count(*) filter (where a.is_correct)::integer score
      from public.duel_answers a where a.duel_id = d.id and a.user_id = o.other
    ) theirs
    where uid in (d.challenger_id, d.opponent_id)
    order by d.created_at desc
    limit 20;
end;
$$;

-- Refuse or remove a duel: either player.
create or replace function public.delete_duel(p_duel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.duels where id = p_duel and uid in (challenger_id, opponent_id);
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public._drop_duels_with_friendship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.duels d
    where least(d.challenger_id, d.opponent_id) = least(old.requester_id, old.addressee_id)
      and greatest(d.challenger_id, d.opponent_id) = greatest(old.requester_id, old.addressee_id);
  return old;
end;
$$;

create trigger friendships_drop_duels after delete on public.friendships
  for each row execute function public._drop_duels_with_friendship();

create or replace function public._drop_duel_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications where dedupe_key in ('duel:' || old.id, 'duel_finished:' || old.id);
  return old;
end;
$$;

create trigger duels_drop_notifications after delete on public.duels
  for each row execute function public._drop_duel_notifications();

revoke execute on function public._playable_duel(uuid) from public, anon, authenticated;
revoke execute on function public._drop_duels_with_friendship() from public, anon, authenticated;
revoke execute on function public._drop_duel_notifications() from public, anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.create_duel(uuid, uuid)',
    'public.duel_question(uuid)',
    'public.answer_duel(uuid, integer, integer)',
    'public.my_duels()',
    'public.delete_duel(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
