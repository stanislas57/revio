-- Achievement copy in plain French: "série" instead of "streak" (the word the app shows everywhere).
-- Same catalogue, same ids, same targets: only two descriptions change.
create or replace function public._achievement_catalog()
returns table (id text, name text, description text, category text, metric text, target integer)
language sql
immutable
set search_path = ''
as $$
  select * from (values
    ('first_session', 'Premier pas',     'Terminer une première séance.',          'volume',     'sessions', 1),
    ('sessions_25',   'Persévérant',     'Terminer 25 séances.',                   'volume',     'sessions', 25),
    ('hours_10',      'Échauffé',        'Cumuler 10 heures de révision.',         'volume',     'seconds',  36000),
    ('hours_100',     'Marathonien',     'Cumuler 100 heures de révision.',        'volume',     'seconds',  360000),
    ('streak_7',      'Régulier',        'Atteindre une série de 7 jours.',        'regularity', 'streak',   7),
    ('streak_30',     'Inarrêtable',     'Atteindre une série de 30 jours.',       'regularity', 'streak',   30),
    ('streak_100',    'Indestructible',  'Atteindre une série de 100 jours.',      'regularity', 'streak',   100),
    ('level_expert',  'Expert',          'Atteindre le niveau Expert (5 000 XP).', 'level',      'xp',       5000),
    ('xp_50000',      'Légende',         'Cumuler 50 000 XP.',                     'level',      'xp',       50000),
    ('first_friend',  'Premier ami',     'Avoir un premier ami sur Revio.',        'social',     'friends',  1),
    ('friends_5',     'Entouré',         'Avoir 5 amis sur Revio.',                'social',     'friends',  5)
  ) as t(id, name, description, category, metric, target);
$$;

revoke execute on function public._achievement_catalog() from public, anon;
grant execute on function public._achievement_catalog() to authenticated;
