-- Revio — an imported report can be deleted in one go (D-91).
--
-- Every import of a document becomes a row of grade_imports. The subjects it CREATED and the grades it ADDED point
-- to it (import_id). Deleting the import deletes them (cascade): the created subjects with all their grades, and the
-- grades added to subjects that existed before. Subjects that existed before stay, with their other grades.
-- Strictly private, like grades and subjects: owner only. The composite foreign keys (import_id, user_id) make it
-- impossible to attach a subject or a grade to someone else's import. Rows imported before this migration have no
-- import_id: they are not affected.

create table public.grade_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create index grade_imports_user_idx on public.grade_imports (user_id, created_at desc);

alter table public.grade_imports enable row level security;

create policy "grade_imports: owner only"
  on public.grade_imports for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.grade_imports from anon;
-- No update: an import is created, then only deleted.
grant select, insert, delete on public.grade_imports to authenticated;

alter table public.subjects add column import_id uuid;
alter table public.subjects
  add constraint subjects_import_fk foreign key (import_id, user_id)
  references public.grade_imports (id, user_id) on delete cascade;
create index subjects_import_idx on public.subjects (import_id) where import_id is not null;

alter table public.grades add column import_id uuid;
alter table public.grades
  add constraint grades_import_fk foreign key (import_id, user_id)
  references public.grade_imports (id, user_id) on delete cascade;
create index grades_import_idx on public.grades (import_id) where import_id is not null;
