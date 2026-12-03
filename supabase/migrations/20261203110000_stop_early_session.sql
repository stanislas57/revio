-- Revio — « Arrêter » a un prix (D-66, owner: Charles). A planned session (a countdown) only earns XP if it goes to its end.
-- Stopped earlier, it is ABANDONED: nothing is credited, and nothing is ever taken from the XP already earned, the
-- purchases or the village. A free stopwatch session has no planned time, so « Terminer » credits as before.
--
-- A grace of 60 seconds before the planned time counts as the end (a timer that lags, a tap a moment early).
-- The rule lives here, in the database, with the server clock (D-14, D-17): the client only shows it.
--
-- The real crediting function keeps its body: it is renamed, locked away from clients, and called by the new
-- finish_study_session once the rule is applied. Mirrored in src/modules/focus/domain/stakes.ts (a test keeps them in step).

alter function public.finish_study_session(uuid) rename to _finish_study_session_credit;
revoke execute on function public._finish_study_session_credit(uuid) from public, anon, authenticated;

create function public.finish_study_session(p_session_id uuid)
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
