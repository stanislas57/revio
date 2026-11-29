-- Revio — shared revision sheets (« Réviser la fiche », « +40 XP si révisée »).
--
-- * A sheet is a title, an optional subject TYPED BY ITS AUTHOR (never read from the private `subjects` table,
--   D-16) and 1 to 50 cards. Creating it shares it with the author's friends and publishes it in the feed.
--   It cannot be edited afterwards (no swapping the content once friends reacted to it).
-- * XP is granted by the database only, to a FRIEND who goes through the sheet (Revio conventions, not an
--   official rule): +40, sheets of 5 cards or more, at least 3 seconds per card between start and end, once per
--   sheet and person (key `sheet:<sheet>:<user>`), at most 3 rewarded sheets per local day. The database cannot
--   know that the cards were really read: these limits only bound the abuse.
-- * Moderation as for comments: a report hides the sheet from the reporter at once, and from everybody but its
--   author after 2 reporters. No automatic alert. Blocking ends the friendship, so it hides the sheets too.

create table public.study_sheets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) >= 3 and char_length(title) <= 80),
  subject_label text check (subject_label is null or char_length(subject_label) between 1 and 40),
  card_count integer not null check (card_count between 1 and 50),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create index study_sheets_owner_idx on public.study_sheets (owner_id, created_at desc);

create table public.sheet_cards (
  sheet_id uuid not null references public.study_sheets (id) on delete cascade,
  position integer not null check (position between 1 and 50),
  front text not null check (char_length(btrim(front)) >= 1 and char_length(front) <= 300),
  back text not null check (char_length(btrim(back)) >= 1 and char_length(back) <= 600),
  primary key (sheet_id, position)
);

create table public.sheet_reviews (
  sheet_id uuid not null references public.study_sheets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  started_at timestamptz not null default now(),
  reviewed_at timestamptz,
  primary key (sheet_id, user_id)
);

create table public.sheet_reports (
  sheet_id uuid not null references public.study_sheets (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text not null default 'other' check (reason in ('insult', 'harassment', 'personal_info', 'other')),
  created_at timestamptz not null default now(),
  primary key (sheet_id, user_id)
);

create or replace function public.has_reported_sheet(p_sheet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sheet_reports r where r.sheet_id = p_sheet and r.user_id = (select auth.uid())
  );
$$;

alter table public.study_sheets enable row level security;
alter table public.sheet_cards enable row level security;
alter table public.sheet_reviews enable row level security;
alter table public.sheet_reports enable row level security;

create policy "study_sheets: author, or friends unless hidden or reported"
  on public.study_sheets for select to authenticated
  using (
    owner_id = (select auth.uid())
    or (
      hidden_at is null
      and public.are_friends((select auth.uid()), owner_id)
      and not public.has_reported_sheet(id)
    )
  );
create policy "study_sheets: author deletes"
  on public.study_sheets for delete to authenticated
  using (owner_id = (select auth.uid()));

-- The sheets subquery is filtered by the sheets RLS.
create policy "sheet_cards: readable with the sheet"
  on public.sheet_cards for select to authenticated
  using (exists (select 1 from public.study_sheets s where s.id = sheet_id));

create policy "sheet_reviews: own rows"
  on public.sheet_reviews for select to authenticated
  using (user_id = (select auth.uid()));

create policy "sheet_reports: reporter reads"
  on public.sheet_reports for select to authenticated
  using (user_id = (select auth.uid()));
create policy "sheet_reports: report a friend's readable sheet"
  on public.sheet_reports for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.study_sheets s where s.id = sheet_id and s.owner_id <> (select auth.uid())
    )
  );

revoke all on public.study_sheets, public.sheet_cards, public.sheet_reviews, public.sheet_reports
  from anon, authenticated;
grant select, delete on public.study_sheets to authenticated;
grant select on public.sheet_cards, public.sheet_reviews, public.sheet_reports to authenticated;
grant insert (sheet_id, reason) on public.sheet_reports to authenticated;

create or replace function public._hide_reported_sheet()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.study_sheets set hidden_at = coalesce(hidden_at, now())
    where id = new.sheet_id
      and (select count(*) from public.sheet_reports r where r.sheet_id = new.sheet_id) >= 2;
  return new;
end;
$$;

create trigger sheet_reports_hide after insert on public.sheet_reports
  for each row execute function public._hide_reported_sheet();

-- ---------------------------------------------------------------------------
-- Feed: a new kind of post, so that reactions and comments work on sheets too
-- ---------------------------------------------------------------------------

alter table public.posts
  add column sheet_id uuid unique references public.study_sheets (id) on delete cascade,
  drop constraint posts_type_check,
  add constraint posts_type_check check (type in ('study_session_completed', 'sheet_shared')),
  add constraint posts_sheet_check check ((type = 'sheet_shared') = (sheet_id is not null));

alter table public.xp_transactions
  drop constraint xp_transactions_reason_check,
  add constraint xp_transactions_reason_check check (reason in (
    'study_duration', 'daily_goal', 'streak_milestone', 'planned_session',
    'session_completed', 'streak_bonus', 'challenge', 'adjustment', 'sheet_review'
  ));

-- p_cards: [{"front": "…", "back": "…"}, …] in reading order.
create or replace function public.create_study_sheet(p_title text, p_subject_label text, p_cards jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  label text := nullif(btrim(coalesce(p_subject_label, '')), '');
  n integer;
  sid uuid;
begin
  if jsonb_typeof(p_cards) is distinct from 'array' then
    raise exception 'cards must be a list' using errcode = '22023';
  end if;
  n := jsonb_array_length(p_cards);
  if n < 1 or n > 50 then
    raise exception 'between 1 and 50 cards' using errcode = '22023';
  end if;
  if concat_ws(' ', p_title, label, (
       select string_agg(concat_ws(' ', c ->> 'front', c ->> 'back'), ' ') from jsonb_array_elements(p_cards) c
     )) ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed' using errcode = 'RV002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('sheets:' || uid::text, 0));
  if (
    select count(*) from public.study_sheets s
    where s.owner_id = uid and s.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'too many sheets today' using errcode = 'RV003';
  end if;

  insert into public.study_sheets (owner_id, title, subject_label, card_count)
    values (uid, btrim(p_title), label, n) returning id into sid;
  insert into public.sheet_cards (sheet_id, position, front, back)
    select sid, t.ord::integer, btrim(t.card ->> 'front'), btrim(t.card ->> 'back')
    from jsonb_array_elements(p_cards) with ordinality as t(card, ord);
  insert into public.posts (user_id, type, sheet_id, duration_minutes, earned_xp, streak_days)
    values (uid, 'sheet_shared', sid, 0, 0, 0);
  return sid;
end;
$$;

-- Whether the caller may read this sheet (same rule as the policy).
create or replace function public._can_read_sheet(p_sheet uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.study_sheets s
    where s.id = p_sheet
      and (
        s.owner_id = (select auth.uid())
        or (
          s.hidden_at is null
          and public.are_friends((select auth.uid()), s.owner_id)
          and not public.has_reported_sheet(s.id)
        )
      )
  );
$$;

-- Opens a review: the clock of the minimum duration starts (again) here.
create or replace function public.start_sheet_review(p_sheet uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  if not public._can_read_sheet(p_sheet) then
    raise exception 'sheet not found' using errcode = 'P0002';
  end if;
  insert into public.sheet_reviews (sheet_id, user_id) values (p_sheet, uid)
    on conflict (sheet_id, user_id) do update set started_at = now();
end;
$$;

-- Closes a review and grants the XP. Returns {"xp": n, "outcome": "rewarded" | "own" | "short_sheet" |
-- "already" | "daily_cap"}.
create or replace function public.complete_sheet_review(p_sheet uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  s public.study_sheets;
  started timestamptz;
  tz text;
  today date;
  n integer;
begin
  select * into s from public.study_sheets where id = p_sheet;
  if s.id is null or not public._can_read_sheet(p_sheet) then
    raise exception 'sheet not found' using errcode = 'P0002';
  end if;
  -- One completion at a time per person, so that the daily cap holds.
  perform pg_advisory_xact_lock(hashtextextended('sheet_xp:' || uid::text, 0));
  select r.started_at into started from public.sheet_reviews r where r.sheet_id = p_sheet and r.user_id = uid;
  if started is null then
    raise exception 'review not started' using errcode = '55000';
  end if;
  if now() - started < make_interval(secs => s.card_count * 3) then
    raise exception 'too fast' using errcode = 'RV011';
  end if;
  update public.sheet_reviews set reviewed_at = coalesce(reviewed_at, now())
    where sheet_id = p_sheet and user_id = uid;

  if s.owner_id = uid then
    return jsonb_build_object('xp', 0, 'outcome', 'own');
  end if;
  if s.card_count < 5 then
    return jsonb_build_object('xp', 0, 'outcome', 'short_sheet');
  end if;
  if exists (
    select 1 from public.xp_transactions x
    where x.user_id = uid and x.idempotency_key = 'sheet:' || p_sheet || ':' || uid
  ) then
    return jsonb_build_object('xp', 0, 'outcome', 'already');
  end if;
  tz := coalesce((select u.timezone from public.user_settings u where u.user_id = uid), 'Europe/Paris');
  today := (now() at time zone tz)::date;
  if (
    select count(*) from public.xp_transactions x
    where x.user_id = uid and x.reason = 'sheet_review' and (x.created_at at time zone tz)::date = today
  ) >= 3 then
    return jsonb_build_object('xp', 0, 'outcome', 'daily_cap');
  end if;

  insert into public.xp_transactions (user_id, amount, reason, idempotency_key)
    values (uid, 40, 'sheet_review', 'sheet:' || p_sheet || ':' || uid)
    on conflict (user_id, idempotency_key) do nothing;
  get diagnostics n = row_count;
  if n = 0 then
    return jsonb_build_object('xp', 0, 'outcome', 'already');
  end if;
  insert into public.user_stats as u (user_id, total_xp)
    values (uid, (select coalesce(sum(x.amount), 0) from public.xp_transactions x where x.user_id = uid))
    on conflict (user_id) do update set total_xp = excluded.total_xp, updated_at = now();
  return jsonb_build_object('xp', 40, 'outcome', 'rewarded');
end;
$$;

-- « Révisée par N amis »: a number only, for the sheets the caller can read; the author's own passes excluded.
create or replace function public.sheet_review_counts(p_sheets uuid[])
returns table (sheet_id uuid, reviews integer)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, count(r.user_id)::integer
  from public.study_sheets s
  left join public.sheet_reviews r
    on r.sheet_id = s.id and r.reviewed_at is not null and r.user_id <> s.owner_id
  where s.id = any (p_sheets) and public._can_read_sheet(s.id)
  group by s.id;
$$;

revoke execute on function public._hide_reported_sheet() from public, anon, authenticated;
revoke execute on function public._can_read_sheet(uuid) from public, anon, authenticated;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.has_reported_sheet(uuid)',
    'public.create_study_sheet(text, text, jsonb)',
    'public.start_sheet_review(uuid)',
    'public.complete_sheet_review(uuid)',
    'public.sheet_review_counts(uuid[])'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
