-- Revio — arrange « Ma forêt » by dragging the trees (D-116, owner: Charles).
--
-- A tree is a finished session (D-70); by default it stands where spotFor() puts it. When the owner drags it, its new
-- place is kept here, in scene units (the scene is 360 wide). No row = the automatic place. Strictly owner only, like
-- the sessions themselves: nobody else can read where the trees stand. Nothing here touches XP.

create table public.forest_spots (
  session_id uuid primary key references public.study_sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  x real not null check (x >= 0 and x <= 360),
  y real not null check (y >= 0 and y <= 100000),
  updated_at timestamptz not null default now()
);

create index forest_spots_user_idx on public.forest_spots (user_id);

alter table public.forest_spots enable row level security;

create policy "forest_spots: owner reads"
  on public.forest_spots for select to authenticated
  using (user_id = (select auth.uid()));

-- Only a tree of one's own: the session must belong to the caller.
create policy "forest_spots: owner places"
  on public.forest_spots for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.study_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
  );

create policy "forest_spots: owner moves"
  on public.forest_spots for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.study_sessions s where s.id = session_id and s.user_id = (select auth.uid()))
  );

create policy "forest_spots: owner resets"
  on public.forest_spots for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.forest_spots from anon, authenticated;
grant select, insert, update, delete on public.forest_spots to authenticated;
