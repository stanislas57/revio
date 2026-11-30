-- Revio — hours of an exam (owner: Stan). Optional "wall clock" times, as on calendar_events: both or none,
-- and the end after the start. The existing owner-only policy and table grants of exams cover the new columns.

alter table public.exams
  add column start_time time,
  add column end_time time,
  add constraint exams_times_pair check ((start_time is null) = (end_time is null)),
  add constraint exams_times_order check (end_time is null or end_time > start_time);
