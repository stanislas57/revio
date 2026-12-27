-- Revio — Social: the end-of-session photo of a feed post (D-109).
--
-- Users may be minors, so the photo ships WITH its safeguards, all enforced here and not only in the UI:
--   * one photo per session post, added by the post's author within 30 minutes of the end of the session (« sur le
--     moment »), never on a shared sheet;
--   * readable by the author and the author's friends only, like the post; never by blocked people;
--   * it lives 24 hours: unreadable once expired, then deleted by purge_expired_post_photos() (called when a feed is
--     read: no scheduler needed). Revio keeps as little as possible;
--   * the author deletes it whenever they want; nobody can edit it;
--   * anyone who can read it can report it: it disappears for them at once, and for everybody except its author after
--     2 different reporters (Revio convention, as for comments). Reports are read by the founders in the SQL editor:
--     NOBODY is alerted automatically;
--   * the caption refuses links; the picture is re-encoded by the browser (no location or phone metadata) and its
--     size is bounded here.
-- The picture is stored in the row (base64, at most ~300 KB) rather than in Supabase Storage: it keeps the whole rule in
-- RLS, testable on PGlite like the rest, and the 24-hour purge keeps the table small. Moving it to Storage later is
-- possible without changing the app's screens.

create table public.post_photos (
  post_id uuid primary key references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  mime text not null check (mime in ('image/jpeg', 'image/webp')),
  data_base64 text not null check (char_length(data_base64) between 100 and 400000),
  caption text check (caption is null or (char_length(btrim(caption)) >= 1 and char_length(caption) <= 120)),
  -- Set after 2 different reports; only the author still sees it then.
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index post_photos_expires_idx on public.post_photos (expires_at);
create index post_photos_user_idx on public.post_photos (user_id);

create table public.post_photo_reports (
  post_id uuid not null references public.post_photos (post_id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_photos enable row level security;
alter table public.post_photo_reports enable row level security;

create or replace function public.has_reported_photo(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.post_photo_reports r
    where r.post_id = p_post and r.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.has_reported_photo(uuid) from public, anon;
grant execute on function public.has_reported_photo(uuid) to authenticated;

-- The posts subquery is filtered by the posts RLS: only on posts the caller can read (author or friends).
create policy "post_photos: author or friends read while it lives"
  on public.post_photos for select to authenticated
  using (
    expires_at > now()
    and (
      user_id = (select auth.uid())
      or (
        hidden_at is null
        and exists (select 1 from public.posts p where p.id = post_id)
        and not public.is_blocked_with(user_id)
        and not public.has_reported_photo(post_id)
      )
    )
  );

create policy "post_photos: author adds on their session post, on the moment"
  on public.post_photos for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p
      where p.id = post_id
        and p.user_id = (select auth.uid())
        and p.type = 'study_session_completed'
        and p.created_at > now() - interval '30 minutes'
    )
  );

create policy "post_photos: author deletes"
  on public.post_photos for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.post_photos from anon, authenticated;
grant select, delete on public.post_photos to authenticated;
grant insert (post_id, mime, data_base64, caption) on public.post_photos to authenticated;

create policy "post_photo_reports: reporter reads"
  on public.post_photo_reports for select to authenticated
  using (user_id = (select auth.uid()));

-- The photos subquery is filtered by the photos RLS: only a photo the caller can read, never their own.
create policy "post_photo_reports: report a readable photo"
  on public.post_photo_reports for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.post_photos ph where ph.post_id = post_photo_reports.post_id and ph.user_id <> (select auth.uid())
    )
  );

revoke all on public.post_photo_reports from anon, authenticated;
grant select on public.post_photo_reports to authenticated;
grant insert (post_id) on public.post_photo_reports to authenticated;

-- Keep in sync with src/modules/social/domain/photos.ts.
create or replace function public._check_post_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.caption is not null
     and new.caption ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed in captions' using errcode = 'RV002';
  end if;
  -- The dates are the server's, whatever the request says.
  new.created_at := now();
  new.expires_at := now() + interval '24 hours';
  new.hidden_at := null;
  return new;
end;
$$;

revoke execute on function public._check_post_photo() from public, anon, authenticated;

create trigger post_photos_check before insert on public.post_photos
  for each row execute function public._check_post_photo();

create or replace function public._hide_reported_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.post_photos set hidden_at = coalesce(hidden_at, now())
    where post_id = new.post_id
      and (select count(*) from public.post_photo_reports r where r.post_id = new.post_id) >= 2;
  return new;
end;
$$;

revoke execute on function public._hide_reported_photo() from public, anon, authenticated;

create trigger post_photo_reports_hide after insert on public.post_photo_reports
  for each row execute function public._hide_reported_photo();

-- Deletes every expired photo (and its reports, by cascade). Any signed-in user may call it: it only removes what nobody
-- can read anymore, and returns how many.
create or replace function public.purge_expired_post_photos()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from public.post_photos where expires_at <= now();
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.purge_expired_post_photos() from public, anon;
grant execute on function public.purge_expired_post_photos() to authenticated;
