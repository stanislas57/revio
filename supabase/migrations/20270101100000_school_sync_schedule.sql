-- Revio — scheduled sync of Pronote / École Directe grades, even when the app is closed (D-112).
--
-- A Supabase scheduled task (pg_cron, set up by hand: see docs/SYNC.md, the secret never goes in a migration) calls
-- the Revio route /api/cron/school-sync every hour. That route uses the server-only secret key to read the links that
-- are due and write each person's grades, filtering by user_id on every request.

alter table public.school_connections
  -- When a run took this link (so two runs never log in twice with the same Pronote token).
  add column sync_claimed_at timestamptz,
  -- The service refused the stored credentials: no automatic retry until the person reconnects (no account lockout).
  add column needs_relink boolean not null default false;

create index school_connections_due_idx on public.school_connections (last_synced_at nulls first)
  where not needs_relink;

-- Takes up to `max_links` links not read for `stale_minutes`, not marked « reconnect », not taken by a run in the last
-- 10 minutes, oldest first; marks them taken. For the scheduled route only (service_role), never for people.
create function public.claim_school_syncs(max_links integer, stale_minutes integer)
returns table (
  user_id uuid,
  provider text,
  instance_url text,
  username text,
  account_kind smallint,
  device_uuid uuid,
  token_ciphertext text,
  import_id uuid
)
language sql
security invoker
set search_path = ''
as $$
  with due as (
    select c.user_id, c.provider
      from public.school_connections c
     where not c.needs_relink
       and (c.last_synced_at is null or c.last_synced_at < now() - make_interval(mins => greatest(stale_minutes, 30)))
       and (c.sync_claimed_at is null or c.sync_claimed_at < now() - interval '10 minutes')
     order by c.last_synced_at nulls first
     limit least(greatest(max_links, 0), 50)
     for update skip locked
  )
  update public.school_connections c
     set sync_claimed_at = now()
    from due
   where c.user_id = due.user_id and c.provider = due.provider
  returning c.user_id, c.provider, c.instance_url, c.username, c.account_kind, c.device_uuid, c.token_ciphertext,
            c.import_id;
$$;

revoke all on function public.claim_school_syncs(integer, integer) from public, anon, authenticated;
grant execute on function public.claim_school_syncs(integer, integer) to service_role;
