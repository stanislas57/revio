-- « Encourager » (variant B, D-93): one tap sends the buddy a notification « t'encourage ». No text is sent (people may
-- be minors): only the kind, the sender and the day. Once a day per sender: the dedupe key holds the sender's local
-- day, so a second tap the same day inserts nothing. Only the accepted buddy can be cheered.

alter table public.notifications
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'friend_request', 'friend_accepted', 'post_reaction', 'post_comment', 'session_joined', 'group_invite',
    'buddy_request', 'buddy_accepted', 'duel_request', 'duel_finished', 'group_challenge', 'buddy_cheer'
  ));

-- True when the cheer was sent, false when one was already sent today.
create or replace function public.cheer_buddy()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  b public.buddies;
  partner uuid;
  tz text;
  dedupe text;
begin
  select * into b from public.buddies
    where status = 'accepted' and uid in (requester_id, addressee_id);
  if b.id is null then
    raise exception 'no buddy' using errcode = 'P0002';
  end if;
  partner := case when b.requester_id = uid then b.addressee_id else b.requester_id end;
  tz := coalesce((select s.timezone from public.user_settings s where s.user_id = uid), 'Europe/Paris');
  dedupe := 'cheer:' || b.id || ':' || uid || ':' || (now() at time zone tz)::date;
  if exists (select 1 from public.notifications n where n.user_id = partner and n.dedupe_key = dedupe) then
    return false;
  end if;
  perform public._notify(partner, 'buddy_cheer', uid, dedupe);
  return true;
end;
$$;

revoke execute on function public.cheer_buddy() from public, anon;
grant execute on function public.cheer_buddy() to authenticated;
