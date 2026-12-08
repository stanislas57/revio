-- Revio — the discussion of a study group. Users may be minors, so it ships WITH the safeguards of the comments
-- (D-46), all enforced here:
--   * only the group's members read and write it (an invited person does not, a former member no longer does);
--   * 280 characters, no link, at most 20 messages per person per 10 minutes, no edit;
--   * the author or the group's owner deletes a message;
--   * any member reports a message of somebody else: it disappears for them at once, and for everybody except its
--     author after 2 different reporters. Reports are read by hand in the SQL editor: NOBODY is alerted;
--   * people blocked with the reader are left out, both ways;
--   * no notification and no unread counter (anti-pressure): the discussion is read when the group is opened.
-- Every write goes through a security definer function, like the rest of the groups.

create table public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) >= 1 and char_length(body) <= 280),
  -- Set after 2 different reports; only the author still sees it then.
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create index group_messages_group_idx on public.group_messages (group_id, created_at desc);
create index group_messages_user_idx on public.group_messages (user_id, created_at desc);

create table public.group_message_reports (
  message_id uuid not null references public.group_messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null default 'other' check (reason in ('insult', 'harassment', 'personal_info', 'other')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create index group_message_reports_user_idx on public.group_message_reports (user_id);

create or replace function public.has_reported_group_message(p_message uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_message_reports r
    where r.message_id = p_message and r.user_id = (select auth.uid())
  );
$$;

alter table public.group_messages enable row level security;
alter table public.group_message_reports enable row level security;

-- Direct reads (the app lists through group_messages_list below, which applies the same rules).
create policy "group_messages: author, or members of the group"
  on public.group_messages for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      hidden_at is null
      and public.my_group_status(group_id) = 'member'
      and not public.is_blocked_with(user_id)
      and not public.has_reported_group_message(id)
    )
  );

create policy "group_message_reports: reporter reads"
  on public.group_message_reports for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.group_messages, public.group_message_reports from anon, authenticated;
grant select on public.group_messages, public.group_message_reports to authenticated;

-- Keep in sync with src/modules/social/domain/group-messages.ts.
create or replace function public.post_group_message(p_group uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  mid uuid;
begin
  if public.my_group_status(p_group) is distinct from 'member' then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  if p_body ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed' using errcode = 'RV002';
  end if;
  -- One writer at a time per person, so two parallel requests cannot both pass the count.
  perform pg_advisory_xact_lock(hashtextextended('group_message:' || uid::text, 0));
  if (
    select count(*) from public.group_messages m
    where m.user_id = uid and m.created_at > now() - interval '10 minutes'
  ) >= 20 then
    raise exception 'too many messages' using errcode = 'RV003';
  end if;
  insert into public.group_messages (group_id, user_id, body) values (p_group, uid, btrim(p_body))
    returning id into mid;
  return mid;
end;
$$;

-- The author, or the owner of the group (while still its owner).
create or replace function public.delete_group_message(p_message uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  delete from public.group_messages m
    where m.id = p_message
      and (m.user_id = uid or exists (select 1 from public.groups g where g.id = m.group_id and g.owner_id = uid));
  if not found then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
end;
$$;

-- A member reports a message of somebody else that they can read. Reporting twice changes nothing.
create or replace function public.report_group_message(p_message uuid, p_reason text default 'other')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  gid uuid;
begin
  select m.group_id into gid from public.group_messages m
    where m.id = p_message and m.user_id <> uid and m.hidden_at is null and not public.is_blocked_with(m.user_id);
  if gid is null or public.my_group_status(gid) is distinct from 'member' then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
  insert into public.group_message_reports (message_id, user_id, reason) values (p_message, uid, p_reason)
    on conflict (message_id, user_id) do nothing;
  update public.group_messages set hidden_at = coalesce(hidden_at, now())
    where id = p_message
      and (select count(*) from public.group_message_reports r where r.message_id = p_message) >= 2;
end;
$$;

-- The last 50 messages the caller may read, oldest first, with the author's public name (members who are not
-- friends see each other's username in the group: accepting the invitation is the consent, as for the bar).
create or replace function public.group_messages_list(p_group uuid)
returns table (
  id uuid, user_id uuid, username text, display_name text, avatar_url text, body text,
  created_at timestamptz, is_mine boolean, can_delete boolean, hidden boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  owner boolean;
begin
  if public.my_group_status(p_group) is distinct from 'member' then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  owner := exists (select 1 from public.groups g where g.id = p_group and g.owner_id = uid);
  return query
    select x.id, x.user_id, x.username, x.display_name, x.avatar_url, x.body, x.created_at,
           x.is_mine, x.can_delete, x.hidden
    from (
      select m.id, m.user_id, p.username, p.display_name, p.avatar_url, m.body, m.created_at,
             m.user_id = uid as is_mine, (m.user_id = uid or owner) as can_delete,
             m.hidden_at is not null as hidden
      from public.group_messages m
      join public.profiles p on p.id = m.user_id
      where m.group_id = p_group
        and (
          m.user_id = uid
          or (m.hidden_at is null and not public.is_blocked_with(m.user_id)
              and not public.has_reported_group_message(m.id))
        )
      order by m.created_at desc, m.id desc
      limit 50
    ) x
    order by x.created_at, x.id;
end;
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.has_reported_group_message(uuid)',
    'public.post_group_message(uuid, text)',
    'public.delete_group_message(uuid)',
    'public.report_group_message(uuid, text)',
    'public.group_messages_list(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
end;
$$;
