-- Revio — Social: lightning / heart reactions, comments, and the moderation that must exist before comments open.
--
-- Users may be minors, so comments ship WITH their safeguards, all enforced here and not only in the UI:
--   * a comment is readable by the post's author and the author's friends, like the post itself;
--   * the post's author and the comment's author can delete it; nobody can edit it;
--   * links are refused, and a person can write at most 20 comments per 10 minutes;
--   * anyone who can read a comment can report it: it disappears for them at once, and for everybody except its
--     author after 2 different reporters (Revio convention). Reports are read by the founders in the SQL editor:
--     NOBODY is alerted automatically;
--   * blocking removes the friendship, forbids new requests both ways and hides each other's comments.

-- ---------------------------------------------------------------------------
-- Reactions: one of each kind per person and per post
-- ---------------------------------------------------------------------------

alter table public.post_reactions
  add column kind text not null default 'bravo' check (kind in ('bravo', 'bolt', 'heart'));

alter table public.post_reactions
  drop constraint post_reactions_pkey,
  add primary key (post_id, user_id, kind);

-- ---------------------------------------------------------------------------
-- Blocks: private to the person who blocks (the blocked one is never told)
-- ---------------------------------------------------------------------------

create table public.user_blocks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked_id),
  check (user_id <> blocked_id)
);

create index user_blocks_blocked_idx on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

create policy "user_blocks: owner reads"
  on public.user_blocks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "user_blocks: owner unblocks"
  on public.user_blocks for delete to authenticated
  using (user_id = (select auth.uid()));

-- Created through block_user() only, which also removes the friendship.
revoke all on public.user_blocks from anon, authenticated;
grant select, delete on public.user_blocks to authenticated;

-- True when one of the two blocked the other. Answers only about the caller, so it cannot be used to probe others.
create or replace function public.is_blocked_with(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.user_id = (select auth.uid()) and b.blocked_id = p_other)
       or (b.user_id = p_other and b.blocked_id = (select auth.uid()))
  );
$$;

revoke execute on function public.is_blocked_with(uuid) from public, anon;
grant execute on function public.is_blocked_with(uuid) to authenticated;

create or replace function public.block_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_user = uid then
    raise exception 'cannot block yourself' using errcode = '22023';
  end if;
  insert into public.user_blocks (user_id, blocked_id) values (uid, p_user)
    on conflict (user_id, blocked_id) do nothing;
  delete from public.friendships
    where (requester_id = uid and addressee_id = p_user) or (requester_id = p_user and addressee_id = uid);
  delete from public.notifications
    where (user_id = uid and actor_id = p_user) or (user_id = p_user and actor_id = uid);
end;
$$;

revoke execute on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

create or replace function public._refuse_blocked_friendship()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.user_blocks b
    where (b.user_id = new.requester_id and b.blocked_id = new.addressee_id)
       or (b.user_id = new.addressee_id and b.blocked_id = new.requester_id)
  ) then
    -- Its own code: the app answers with a neutral sentence that does not say who blocked whom.
    raise exception 'friendship not possible' using errcode = 'RV001';
  end if;
  return new;
end;
$$;

revoke execute on function public._refuse_blocked_friendship() from public, anon, authenticated;

create trigger friendships_refuse_blocked before insert on public.friendships
  for each row execute function public._refuse_blocked_friendship();

-- ---------------------------------------------------------------------------
-- Comments and reports
-- ---------------------------------------------------------------------------

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) >= 1 and char_length(body) <= 280),
  -- Set after 2 different reports; only the author still sees it then.
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create index post_comments_post_idx on public.post_comments (post_id, created_at);
create index post_comments_user_idx on public.post_comments (user_id, created_at desc);

create table public.comment_reports (
  comment_id uuid not null references public.post_comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text not null default 'other' check (reason in ('insult', 'harassment', 'personal_info', 'other')),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.comment_reports enable row level security;

create or replace function public.has_reported_comment(p_comment uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.comment_reports r
    where r.comment_id = p_comment and r.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.has_reported_comment(uuid) from public, anon;
grant execute on function public.has_reported_comment(uuid) to authenticated;

alter table public.post_comments enable row level security;

-- The posts subquery is filtered by the posts RLS: only on posts the caller can read.
create policy "post_comments: readable with the post"
  on public.post_comments for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      hidden_at is null
      and exists (select 1 from public.posts p where p.id = post_id)
      and not public.is_blocked_with(user_id)
      and not public.has_reported_comment(id)
    )
  );

create policy "post_comments: comment a visible post"
  on public.post_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.posts p where p.id = post_id and not public.is_blocked_with(p.user_id)
    )
  );

create policy "post_comments: comment author or post author deletes"
  on public.post_comments for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.posts p where p.id = post_id and p.user_id = (select auth.uid()))
  );

revoke all on public.post_comments from anon, authenticated;
grant select, delete on public.post_comments to authenticated;
grant insert (post_id, body) on public.post_comments to authenticated;

create policy "comment_reports: reporter reads"
  on public.comment_reports for select to authenticated
  using (user_id = (select auth.uid()));

-- The comments subquery is filtered by the comments RLS: only what the caller can read, never their own.
create policy "comment_reports: report a readable comment"
  on public.comment_reports for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.post_comments c where c.id = comment_id and c.user_id <> (select auth.uid())
    )
  );

revoke all on public.comment_reports from anon, authenticated;
grant select on public.comment_reports to authenticated;
grant insert (comment_id, reason) on public.comment_reports to authenticated;

-- Keep in sync with src/modules/social/domain/comments.ts.
create or replace function public._check_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.body ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed in comments' using errcode = 'RV002';
  end if;
  -- One writer at a time per person, so two parallel requests cannot both pass the count.
  perform pg_advisory_xact_lock(hashtextextended('comment:' || new.user_id::text, 0));
  if (
    select count(*) from public.post_comments c
    where c.user_id = new.user_id and c.created_at > now() - interval '10 minutes'
  ) >= 20 then
    raise exception 'too many comments' using errcode = 'RV003';
  end if;
  return new;
end;
$$;

revoke execute on function public._check_comment() from public, anon, authenticated;

create trigger post_comments_check before insert on public.post_comments
  for each row execute function public._check_comment();

create or replace function public._hide_reported_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.post_comments set hidden_at = coalesce(hidden_at, now())
    where id = new.comment_id
      and (select count(*) from public.comment_reports r where r.comment_id = new.comment_id) >= 2;
  return new;
end;
$$;

revoke execute on function public._hide_reported_comment() from public, anon, authenticated;

create trigger comment_reports_hide after insert on public.comment_reports
  for each row execute function public._hide_reported_comment();

-- ---------------------------------------------------------------------------
-- Notifications: a comment (never its text), with its own preference
-- ---------------------------------------------------------------------------

alter table public.user_settings add column notify_comments boolean not null default true;

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check
    check (kind in ('friend_request', 'friend_accepted', 'post_reaction', 'post_comment'));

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
           else coalesce(s.notify_reactions, true)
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

create or replace function public._notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.notifications where dedupe_key = 'comment:' || old.id;
    return old;
  end if;
  select p.user_id into owner from public.posts p where p.id = new.post_id;
  if owner is not null then
    perform public._notify(owner, 'post_comment', new.user_id, 'comment:' || new.id);
  end if;
  return new;
end;
$$;

revoke execute on function public._notify_comment() from public, anon, authenticated;

create trigger post_comments_notify after insert or delete on public.post_comments
  for each row execute function public._notify_comment();
