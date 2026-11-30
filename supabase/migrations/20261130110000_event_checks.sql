-- Revio — « Valider mes cours » (owner: Stan). A check says the person validates ONE occurrence of one of their
-- classes or revision slots. Always by hand, never deduced, and it gives no XP. Strictly private (owner only).

-- Lets a check point to an event AND its owner, so it can never point to somebody else's event.
alter table public.calendar_events add constraint calendar_events_id_owner unique (id, user_id);

create table public.event_checks (
  event_id uuid not null,
  occurrence_on date not null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  checked_at timestamptz not null default now(),
  primary key (event_id, occurrence_on),
  foreign key (event_id, user_id) references public.calendar_events (id, user_id) on delete cascade
);

create index event_checks_user_day_idx on public.event_checks (user_id, occurrence_on);

-- Only a real occurrence of a class or a revision, not on a day still to come (in the person's time zone).
-- The start TIME of today's slot is checked by the server action.
create function public.validate_event_check()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  e public.calendar_events;
  zone text;
begin
  select * into e from public.calendar_events where id = new.event_id and user_id = new.user_id;
  if not found then
    raise exception 'event_check: unknown event' using errcode = '23503';
  end if;
  if e.kind not in ('class', 'study') then
    raise exception 'event_check: only a class or a revision can be checked' using errcode = '23514';
  end if;
  if new.occurrence_on < e.starts_on or new.occurrence_on > e.last_on
     or (e.recurrence = 'none' and new.occurrence_on <> e.starts_on)
     or (e.recurrence = 'weekly' and (new.occurrence_on - e.starts_on) % 7 <> 0) then
    raise exception 'event_check: not an occurrence of this event' using errcode = '23514';
  end if;
  select timezone into zone from public.user_settings where user_id = new.user_id;
  if new.occurrence_on > (now() at time zone coalesce(zone, 'Europe/Paris'))::date then
    raise exception 'event_check: this day is still to come' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function public.validate_event_check() from public, anon, authenticated;

create trigger event_checks_validate
  before insert on public.event_checks
  for each row execute function public.validate_event_check();

alter table public.event_checks enable row level security;

create policy "event_checks: owner only"
  on public.event_checks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- No update, and the client never writes the owner or the time of the check.
revoke all on public.event_checks from anon, authenticated;
grant select, delete on public.event_checks to authenticated;
grant insert (event_id, occurrence_on) on public.event_checks to authenticated;
