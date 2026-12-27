-- Revio — Pronote: one's grades synchronised from one's own Pronote account (D-110).
--
-- Pronote has no official API: Revio uses an unofficial library (pawnote) on the server, with the « QR code » login of
-- the Pronote mobile app. No password is ever sent to Revio nor kept: only the session token Pronote gives back, which
-- the server encrypts (AES-256-GCM, key in the SCHOOL_TOKEN_KEY server variable, never in the database nor in the
-- repository) before storing it here. Without the key, the stored text is useless.
-- Strictly private, like grades and subjects: owner only. Disconnecting deletes the row (and the token).
-- The synchronised subjects and grades point to a grade_imports row of source 'pronote': deleting it erases them, as
-- for an imported report (D-91). They also carry the Pronote id (external_id), so a new sync updates them instead of
-- duplicating them.

alter table public.grade_imports
  add column source text not null default 'document' check (source in ('document', 'pronote'));

create table public.school_connections (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  provider text not null default 'pronote' check (provider = 'pronote'),
  -- The Pronote server of the school: https only, on index-education.net (checked by the app too).
  instance_url text not null check (instance_url ~ '^https://[a-z0-9.-]+\.index-education\.net/' and char_length(instance_url) <= 300),
  -- The Pronote login of the account, needed to resume the session with the token.
  username text not null check (char_length(username) between 1 and 200),
  account_kind smallint not null check (account_kind between 1 and 10),
  device_uuid uuid not null,
  token_ciphertext text not null check (char_length(token_ciphertext) between 20 and 4000),
  -- Shown to the person (« Lycée X »): nothing else about the school account is kept.
  establishment text check (establishment is null or char_length(establishment) <= 120),
  import_id uuid,
  last_synced_at timestamptz,
  last_error text check (last_error is null or char_length(last_error) <= 300),
  created_at timestamptz not null default now(),
  foreign key (import_id, user_id) references public.grade_imports (id, user_id) on delete set null (import_id)
);

alter table public.school_connections enable row level security;

create policy "school_connections: owner only"
  on public.school_connections for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.school_connections from anon, authenticated;
grant select, insert, update, delete on public.school_connections to authenticated;

-- The Pronote id of a synchronised subject or grade. Null for everything else (typed, imported from a document).
alter table public.subjects add column external_id text check (external_id is null or char_length(external_id) <= 200);
alter table public.grades add column external_id text check (external_id is null or char_length(external_id) <= 200);
alter table public.subjects add constraint subjects_external_unique unique (user_id, external_id);
alter table public.grades add constraint grades_external_unique unique (user_id, external_id);
