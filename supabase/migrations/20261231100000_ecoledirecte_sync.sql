-- Revio — École Directe: one's grades synchronised from one's own École Directe account (D-111).
--
-- Same table as Pronote (D-110), one link per person AND per service. École Directe has no token that lasts: to read
-- the grades again, the server logs in again with the identifier and the password. They are kept ENCRYPTED in
-- token_ciphertext (AES-256-GCM, SCHOOL_TOKEN_KEY server variable, never in the database nor in the repository), with
-- the answer to École Directe's security question. Owner only (RLS unchanged); disconnecting deletes the row.

alter table public.school_connections drop constraint school_connections_pkey;
alter table public.school_connections add primary key (user_id, provider);

alter table public.school_connections drop constraint school_connections_provider_check;
alter table public.school_connections
  add constraint school_connections_provider_check check (provider in ('pronote', 'ecoledirecte'));

-- Each service has its own server: Pronote on index-education.net, École Directe on its single API.
alter table public.school_connections drop constraint school_connections_instance_url_check;
alter table public.school_connections
  add constraint school_connections_instance_url_check check (
    char_length(instance_url) <= 300
    and (
      (provider = 'pronote' and instance_url ~ '^https://[a-z0-9.-]+\.index-education\.net/')
      or (provider = 'ecoledirecte' and instance_url = 'https://api.ecoledirecte.com/')
    )
  );

alter table public.grade_imports drop constraint grade_imports_source_check;
alter table public.grade_imports
  add constraint grade_imports_source_check check (source in ('document', 'pronote', 'ecoledirecte'));
