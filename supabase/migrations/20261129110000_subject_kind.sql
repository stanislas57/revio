-- The kind of a subject, as the "Ajouter une matière" screen offers it: specialty, common core or option.
-- Optional and purely informational (it does not change any average). Same owner-only RLS as the table.
alter table public.subjects
  add column kind text check (kind is null or kind in ('specialty', 'core', 'option'));

comment on column public.subjects.kind is
  'Optional: specialty, core (common core) or option. Informational only; no calculation uses it.';
