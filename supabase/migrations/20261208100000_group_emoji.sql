-- Revio — an emoji for each study group, picked from a closed list (no free text, no photo: nothing to moderate, no
-- image sent by possibly minor users). Only the owner changes it, through a security definer function, as every
-- other write on groups. The list is the same as GROUP_EMOJIS in src/modules/social/domain/groups.ts.

alter table public.groups
  add column emoji text check (emoji in (
    '📚', '🧪', '🧮', '🌍', '🎨', '🎵', '⚽', '🚀', '💡', '🔥', '🌱', '🦉', '🧠', '📝', '🏆', '⭐'
  ));

-- Same as before, with an optional emoji (a third argument cannot be added in place).
drop function public.create_group(text, integer);

create function public.create_group(p_name text, p_weekly_goal_minutes integer default 600, p_emoji text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
  gid uuid;
begin
  perform public._check_group_limit(uid);
  if p_name ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|gg|be|ch|me|ly|app|co)(/|\M))' then
    raise exception 'links are not allowed' using errcode = 'RV002';
  end if;
  insert into public.groups (name, owner_id, weekly_goal_minutes, emoji)
    values (btrim(p_name), uid, p_weekly_goal_minutes, p_emoji)
    returning id into gid;
  insert into public.group_members (group_id, user_id, status, joined_at) values (gid, uid, 'member', now());
  return gid;
end;
$$;

-- The owner picks another emoji, or none (null: the default icon).
create function public.set_group_emoji(p_group uuid, p_emoji text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public._require_user();
begin
  update public.groups set emoji = p_emoji where id = p_group and owner_id = uid;
  if not found then
    raise exception 'not allowed' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.create_group(text, integer, text) from public, anon;
grant execute on function public.create_group(text, integer, text) to authenticated;
revoke execute on function public.set_group_emoji(uuid, text) from public, anon;
grant execute on function public.set_group_emoji(uuid, text) to authenticated;
