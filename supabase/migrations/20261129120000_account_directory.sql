-- Account directory ("Répertoire des comptes") for the founders, at /admin/comptes.
-- * `app_admins` lists who may open it. Nobody can add themselves: no insert/update/delete grant,
--   rows are added by hand in the Supabase SQL editor (see docs in README, section "Répertoire des comptes").
-- * `admin_list_accounts()` is security definer (it reads auth.users) and refuses any non-admin caller.
--   It never returns passwords (Supabase only stores a bcrypt hash), grades, subjects or gender.
-- * No secret / service_role key is needed: the page calls it with the user's own session.

create table public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.app_admins enable row level security;

grant select on public.app_admins to authenticated;

create policy "app_admins: a user can see only their own row"
  on public.app_admins for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;

create or replace function public.admin_list_accounts()
returns table (
  id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz,
  username text,
  display_name text,
  school_name text,
  study_level text,
  is_admin boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
    select
      u.id,
      u.email::text,
      u.created_at,
      u.last_sign_in_at,
      u.email_confirmed_at,
      p.username,
      p.display_name,
      coalesce(s.name, e.custom_school_name),
      e.study_level,
      exists (select 1 from public.app_admins a where a.user_id = u.id)
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.user_education e on e.user_id = u.id
    left join public.schools s on s.id = e.school_id
    order by u.created_at desc;
end;
$$;

revoke all on function public.is_app_admin() from public, anon;
revoke all on function public.admin_list_accounts() from public, anon;
grant execute on function public.is_app_admin() to authenticated;
grant execute on function public.admin_list_accounts() to authenticated;
