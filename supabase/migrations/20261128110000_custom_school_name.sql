-- A school typed by hand when it is not in the `schools` list.
-- * Stays in `user_education`, whose RLS is owner-only (read, insert, update, delete): nobody else, friends
--   included, can read it. No new grant is needed. It is never added to the public `schools` list.
-- * Nullable: null = none typed. A user has either a listed school or a typed name, never both.
alter table public.user_education
  add column custom_school_name text
    check (char_length(custom_school_name) between 2 and 120 and custom_school_name = btrim(custom_school_name)),
  add constraint user_education_one_school check (school_id is null or custom_school_name is null);

comment on column public.user_education.custom_school_name is
  'School name typed by the user when it is not in the list. Owner-only, never shown to friends.';
