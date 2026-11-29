# Social : le fond à coder (demande de Charles à Stan)

> **Les sept éléments sont codés** (une PR chacun). Le texte ci-dessous est la demande d'origine ; l'état réel est décrit dans
> `src/modules/social/README.md`. `components/mock-social.tsx` n'existe plus.

La page Social montre déjà ces éléments **avec des exemples**, marqués « Données d'exemple », boutons éteints
(`src/modules/social/components/mock-social.tsx`, branchés dans `src/app/(app)/social/page.tsx` et `friends-studying.tsx`).
Il reste à faire le **fond** : tables, RLS, fonctions serveur, XP, tests. Quand un élément est branché, on remplace son composant
`…Mock` par un vrai composant (garder le balisage et les classes : le rendu est celui du design) et on retire le badge.

Tout ce qui suit est une **proposition** : Stan décide des noms et du schéma. Règles de `CLAUDE.md` à respecter partout : nouvelle
table = RLS + policies `to authenticated` + cas dans `scripts/test-rls.mjs` ; **l'XP n'est jamais écrite par le client**
(fonction SQL `security definer` avec `idempotency_key` déterministe) ; entrées validées avec Zod ; `requireUser()` dans chaque
action ; **jamais une note ni une matière** visible d'un autre utilisateur (D-16) ; utilisateurs potentiellement mineurs : collecter
le minimum.

## 1. Fiches partagées (carte du fil + « Réviser la fiche »)

> **Fait** (migration `20261129170000`).

- Tables : `study_sheets` (id, owner, title, subject_label facultatif, card_count, created_at), `sheet_cards` (sheet_id, position,
  front, back), `sheet_reviews` (sheet_id, user_id, reviewed_at, unique (sheet_id, user_id)).
- Visibilité : l'auteur et ses **amis acceptés** (même modèle que `posts`). Pas de matière sans l'accord de l'auteur (D-16).
- Fil : un `post` de type `sheet_shared` (ou une vue qui les unit au fil existant).
- XP « +40 XP si révisée » : seulement quand l'ami **a réellement révisé** la fiche (passage de ses cartes), via une fonction
  `security definer`, `idempotency_key = sheet:<sheet_id>:<user_id>` (une fois par fiche et par personne). Prévoir un plafond
  quotidien pour éviter l'abus.
- À prévoir : créer la fiche (qui la saisit ? import depuis une matière ?) et l'écran de révision des cartes. À cadrer avec Charles.

## 2. Réactions éclair et cœur, commentaires

> **Fait** (migration `20261129130000`, voir `src/modules/social/README.md`). La suite de cette section est la proposition d'origine.

- Aujourd'hui : `post_reactions` ne connaît que le bravo. Ajouter un `kind` (`bravo`, `fire`, `bolt`, `heart`) avec unique
  (post_id, user_id, kind), et une table `post_comments` (post_id, author, body ≤ 280, created_at).
- Commentaires : visibles de l'auteur du post et de ses amis ; suppression par l'auteur du commentaire ou du post ; **modération** :
  signalement et blocage manquent déjà (README social) : à prévoir avant d'ouvrir les commentaires (utilisateurs mineurs).
- Notifications : réutiliser `notifications` (types `post_comment`, `post_reaction`), sans jamais mettre de note ni de contenu de fiche.

## 3. « Rejoindre » un ami en séance

> **Fait** (migration `20261129140000`).

- Un ami en séance partagée (`getLiveFriends`) peut être rejoint : créer une séance Focus **liée** (`study_sessions.joined_from`) ou un
  « salon » léger. Les deux démarrent ensemble ; l'XP de chacun reste calculée par `finish_study_session` (rien de nouveau côté XP).
- Cas à trancher : l'ami arrête avant ; le consentement de l'ami (« accepter qu'on me rejoigne », réglable dans Réglages).
- Aucune matière n'est révélée en direct si l'ami ne la partage pas.

## 4. Duel express

> **Fait** (migration `20261129180000`).

- Tables : `duels` (id, challenger, opponent, subject_label, status, created_at, expires_at), `duel_rounds` (duel_id, question,
  answers), `duel_scores` (duel_id, user_id, score). Questions : tirées des cartes de fiches (point 1) ou d'une banque à créer.
- Règles : deux participants, 5 questions, scores calculés **côté serveur** ; « revanche » = nouveau duel.
- XP éventuelle : `duel:<duel_id>:<user_id>` (jamais écrite par le client).

## 5. Groupes (« Prépa bac SES »)

> **Fait** (migration `20261129150000`).

- Tables : `groups` (id, name, owner, weekly_goal_minutes), `group_members` (group_id, user_id, role, joined_at).
- RLS : un groupe n'est lisible que par ses membres. Invitation par lien ou par ami (réutiliser le mécanisme d'invitation par pseudo).
- La barre « 6 h 20 / 10 h » = somme des minutes de séance **partagées** des membres sur la semaine, par membre (vue ou fonction
  `group_week_progress`), jamais plus que ce que chacun partage déjà dans le fil.
- Limites à fixer : membres par groupe, groupes par personne.

## 6. Binôme (« Série à deux »)

> **Fait** (migration `20261129160000`).

- Table `buddies` (user_a, user_b, since, status), un binôme à la fois, accepté par les deux.
- « Série à deux · 9 j » = nombre de jours consécutifs où **les deux** ont une séance validée (même règle que la série personnelle,
  `user_stats`). Calcul serveur, jamais côté client.
- « Sarah révise en ce moment. Rendez-vous à 17:30 en Chimie » : présence = `getLiveFriends` ; le rendez-vous et la matière ne
  s'affichent que si le binôme les partage.

## 7. Ligue (« Bronze », « Fin dans 2 j », ▲2)

> **Fait**, version simple (migration `20261129190000`).

- Aujourd'hui : `weekly_leaderboard` classe tes amis sur les XP de la semaine. La **ligue** est un autre objet : paliers
  (Bronze, Argent…), montée et descente chaque semaine, adversaires tirés au sort hors du cercle d'amis ?
- À cadrer avec Charles : s'il suffit de nommer le palier d'après l'XP (convention Revio) ou s'il faut de vrais groupes de ligue.
  Une version simple : palier = tranche d'XP de la semaine précédente, « ▲2 » = places gagnées par rapport à la semaine dernière
  (nécessite d'historiser `weekly_leaderboard`), « Fin dans N j » = jours jusqu'à la fin de la semaine (calcul pur, côté serveur).

## Ordre conseillé

1. Réactions + commentaires (petit, réutilise `posts`) → 2. Rejoindre un ami → 3. Groupes → 4. Binôme → 5. Fiches partagées →
2. Duel → 7. Ligue. Une PR par élément, avec sa migration, ses cas `scripts/test-rls.mjs` et un test e2e connecté.
