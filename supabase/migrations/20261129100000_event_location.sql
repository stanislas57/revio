-- Where an event takes place ("Salle B12", "Labo C04"), shown on the timetable cards.
-- * Stays in `calendar_events`, whose RLS is owner-only (a single "for all to authenticated" policy): nobody else can
--   read or change it, so no new policy or grant is needed.
-- * Optional and short: null = no place. Nothing else about the person is stored.
alter table public.calendar_events
  add column location text check (char_length(location) between 1 and 60);

comment on column public.calendar_events.location is
  'Optional place of the event (room, lab…), 1 to 60 characters. Owner-only like the rest of the row.';
