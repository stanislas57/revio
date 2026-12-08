-- Revio — group challenge score: the end bound is included. With `< p_to`, a post published in the same clock tick as
-- the read (p_to = now()) was left out until the next read; this happened in the test database, whose clock counts
-- milliseconds. Same rule otherwise (20261208120000_group_challenges.sql).

create or replace function public._group_challenge_score(p_group uuid, p_from timestamptz, p_to timestamptz)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    floor(
      (select coalesce(sum(x.duration_minutes), 0) from public.posts x
       join public.group_members m on m.user_id = x.user_id and m.group_id = p_group and m.status = 'member'
       where x.created_at >= p_from and x.created_at <= p_to)::numeric
      / nullif((select count(*) from public.group_members m where m.group_id = p_group and m.status = 'member'), 0)
    )::integer,
    0
  );
$$;

revoke execute on function public._group_challenge_score(uuid, timestamptz, timestamptz) from public, anon, authenticated;
