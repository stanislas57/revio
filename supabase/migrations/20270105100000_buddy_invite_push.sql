-- Buddy invitation on the phone (D-146): when X proposes a buddy, the invited friend's browsers that accepted
-- notifications (push_subscriptions, D-131) get « X t'invite à être son binôme ». Only the server's secret key takes
-- the addresses, once per proposal, and at most once a day for the same pair (cancel + propose again sends nothing).

create table public.buddy_invite_pushes (
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (requester_id, addressee_id)
);

alter table public.buddy_invite_pushes enable row level security;

create policy "buddy_invite_pushes: requester reads" on public.buddy_invite_pushes
  for select to authenticated using (requester_id = (select auth.uid()));

revoke all on public.buddy_invite_pushes from anon, authenticated;
grant select on public.buddy_invite_pushes to authenticated;

-- Returns the invited friend's browsers and the name to show, or nothing (proposal gone, answered, older than
-- 10 minutes, or already announced in the last 24 hours).
create function public.claim_buddy_invite_push(p_buddy uuid)
returns table (endpoint text, p256dh text, auth text, requester_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.buddies;
  claimed int;
begin
  select * into b from public.buddies
  where id = p_buddy and status = 'pending' and created_at > now() - interval '10 minutes';
  if b.id is null then
    return;
  end if;
  insert into public.buddy_invite_pushes as p (requester_id, addressee_id)
  values (b.requester_id, b.addressee_id)
  on conflict (requester_id, addressee_id) do update set sent_at = now()
    where p.sent_at < now() - interval '24 hours';
  get diagnostics claimed = row_count;
  if claimed = 0 then
    return;
  end if;
  return query
    select s.endpoint, s.p256dh, s.auth,
      coalesce(nullif(btrim(pr.display_name), ''), '@' || pr.username, 'Un ami')
    from public.push_subscriptions s
    cross join public.profiles pr
    where s.user_id = b.addressee_id and pr.id = b.requester_id;
end;
$$;

revoke all on function public.claim_buddy_invite_push(uuid) from public, anon, authenticated;
grant execute on function public.claim_buddy_invite_push(uuid) to service_role;
