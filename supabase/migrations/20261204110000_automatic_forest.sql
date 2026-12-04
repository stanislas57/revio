-- Revio — the automatic forest (D-70, replaces the shop and the bonus of D-69). Every finished study session plants a
-- tree: the forest is derived from study_sessions by the application, so nothing new is stored.
--
-- The trees already bought stay in forest_trees (nothing is destroyed): readable by their owner only, in the account
-- export, deleted with the account. Nothing can be bought any more, and no new bonus is paid. The bonus lines already in
-- the XP ledger stay (reason 'forest_bonus'), and the weekly ranking keeps ignoring them. The XP ledger was never
-- debited by a purchase, so nobody loses XP or a level.

-- finish_study_session: the early-stop rule of D-66, then the XP engine unchanged. No bonus.
create or replace function public.finish_study_session(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.study_sessions := public._own_session(p_session_id);
begin
  if s.status = 'in_progress'
     and s.planned_minutes is not null
     and public.study_session_seconds(s) < s.planned_minutes * 60 - 60 then
    update public.study_sessions
      set status = 'abandoned', ended_at = now(), paused_at = null
      where id = s.id;
    return jsonb_build_object('abandoned', true, 'session_id', s.id, 'earned_xp', 0);
  end if;
  return public._finish_study_session_credit(p_session_id);
end;
$$;

revoke execute on function public.finish_study_session(uuid) from public, anon;
grant execute on function public.finish_study_session(uuid) to authenticated;

drop function public.forest_buy(text, text);
drop function public.forest_balance();
drop function public.forest_price(text);
drop function public.forest_my_bonus_pct();
drop function public.forest_bonus_pct_for(uuid);
