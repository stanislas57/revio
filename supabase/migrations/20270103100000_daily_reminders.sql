-- Revio — daily reminder, a free web notification (« Revio idéal », D-131).
--
-- At most one a day, at the hour the person chose, only if they have not revised yet that day (their own time zone).
-- Owner only: nobody else can read someone's reminder hour or their browser's push address. The sending is done by
-- the Revio route /api/cron/reminders with the server-only secret key (pg_cron set up by hand: docs/REMINDERS.md).

create table public.daily_reminders (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  enabled boolean not null default false,
  -- Local hour (0..23) in the person's time zone (user_settings.timezone).
  hour smallint not null default 18 check (hour between 0 and 23),
  -- Local day of the last reminder sent: written by the sending route only.
  last_sent_on date,
  updated_at timestamptz not null default now()
);

alter table public.daily_reminders enable row level security;

create policy "daily_reminders: owner reads" on public.daily_reminders
  for select to authenticated using (user_id = (select auth.uid()));
create policy "daily_reminders: owner creates" on public.daily_reminders
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "daily_reminders: owner changes" on public.daily_reminders
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "daily_reminders: owner deletes" on public.daily_reminders
  for delete to authenticated using (user_id = (select auth.uid()));

-- The person chooses whether and when; the day of the last reminder is the server's.
revoke all on public.daily_reminders from anon, authenticated;
grant select, delete on public.daily_reminders to authenticated;
grant insert (enabled, hour) on public.daily_reminders to authenticated;
grant update (enabled, hour, updated_at) on public.daily_reminders to authenticated;

-- One row per browser that accepted the notifications. The keys are the browser's public ones (Web Push).
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 1 and 200),
  auth text not null check (char_length(auth) between 1 and 100),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: owner reads" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push_subscriptions: owner adds" on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push_subscriptions: owner removes" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
grant insert (endpoint, p256dh, auth) on public.push_subscriptions to authenticated;

-- The reminders due now: enabled, at this local hour, not sent today, and no session completed today (local day).
-- Marks them sent for the day, so a second run in the same hour sends nothing. For the sending route only.
create function public.claim_daily_reminders(p_now timestamptz default now())
returns table (user_id uuid, endpoint text, p256dh text, auth text, revised_yesterday boolean)
language sql
security invoker
set search_path = ''
as $$
  with due as (
    select r.user_id, (p_now at time zone coalesce(s.timezone, 'Europe/Paris'))::date as local_day,
           coalesce(s.timezone, 'Europe/Paris') as tz
      from public.daily_reminders r
      left join public.user_settings s on s.user_id = r.user_id
     where r.enabled
       and extract(hour from p_now at time zone coalesce(s.timezone, 'Europe/Paris'))::int = r.hour
       and (r.last_sent_on is null
            or r.last_sent_on < (p_now at time zone coalesce(s.timezone, 'Europe/Paris'))::date)
     for update of r skip locked
  ),
  idle as (
    select d.* from due d
     where not exists (
       select 1 from public.study_sessions ss
        where ss.user_id = d.user_id and ss.status = 'completed'
          and (ss.ended_at at time zone d.tz)::date = d.local_day
     )
  ),
  marked as (
    update public.daily_reminders r set last_sent_on = i.local_day
      from idle i where r.user_id = i.user_id
    returning r.user_id
  )
  select p.user_id, p.endpoint, p.p256dh, p.auth,
         exists (
           select 1 from public.study_sessions ss, idle i
            where i.user_id = p.user_id and ss.user_id = p.user_id and ss.status = 'completed'
              and (ss.ended_at at time zone i.tz)::date = i.local_day - 1
         ) as revised_yesterday
    from public.push_subscriptions p
    join marked m on m.user_id = p.user_id;
$$;

revoke all on function public.claim_daily_reminders(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_daily_reminders(timestamptz) to service_role;
