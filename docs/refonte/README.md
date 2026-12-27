# Refonte : prototype à choisir (décembre 2026)

Page : `/design-system/refonte?v=A|B|C&theme=light|dark`. Elle est publique, n'est liée nulle part et n'est pas indexée.

C'est un prototype : aucun vrai écran n'est modifié, aucune migration, aucune nouvelle librairie (seulement `motion`, déjà installée).
Les données sont inventées et marquées `<MockBadge />`. Les suppressions et l'annulation sont simulées dans la page.

## 1. État des lieux (compte neuf, parcours d'un nouvel utilisateur)

Le parcours a été fait sur le faux serveur local, avec un compte neuf puis 2 matières sans note, à 390 et 1440 px.

| Écran               | Ce qu'il fait vraiment                                                                                                                          | Flou, « de niche », ou incompris par un lycéen                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accueil             | « Ta prochaine action », carte Mes notes, 4 carrés (niveau/XP, série, séances, amis), « Conseils Revio pour 3 jours »                           | **Les 4 carrés sont rendus 3 fois** dans le DOM (bande défilante) : un lecteur d'écran les entend 3 fois. Avec 2 matières, la prochaine action devient « Lance un focus », pas « ajoute une note ». XP, niveau « Novice » et série apparaissent avant toute note. Les conseils occupent la moitié de l'écran, avec 6 cartes identiques « Premier tour 15 min ». |
| Notes               | Moyenne générale, « Quelle note viser ? », liens Répartir mon temps / Mes scénarios / Ajouter une matière, tuiles Matières et Examens, objectif | « Ajouter une matière » apparaît **3 fois** et « Importer un relevé » 2 fois. La moyenne « — » ne dit pas quoi faire. « Mes scénarios » ne dit pas ce que c'est. L'objectif est replié en bas.                                                                                                                                                                  |
| Mes scénarios       | Propositions chiffrées, scénarios enregistrés (0/20), simulateur multi-notes, comparaison A/B                                                   | Quatre outils sur une page. Ils sont répétés sous le simulateur, donc le simulateur contient toute la page Scénarios. « Barème », « Coef. » et « Comparer deux scénarios » sont de niche.                                                                                                                                                                       |
| Simulateur          | « Et si j'avais… au prochain contrôle ? » avec curseur. C'est le cœur utile.                                                                    | Il est noyé : la page Scénarios entière est collée en dessous.                                                                                                                                                                                                                                                                                                  |
| Ajouter une matière | Formulaire : nom, type, coefficient, couleur, objectif, examen                                                                                  | « Type : Spécialité / Tronc commun / Option » et « 0 = affichée, sans effet » sont de niche pour un premier ajout.                                                                                                                                                                                                                                              |
| Répartir mon temps  | Heures par matière, puis placement dans la semaine                                                                                              | Le titre ne dit pas la question à laquelle il répond. La phrase de prudence est longue.                                                                                                                                                                                                                                                                         |
| Importer un relevé  | PDF, photo ou texte collé, analysé localement                                                                                                   | Clair. Mais une fois importé, **rien ne permet de retrouver ni d'annuler l'import** (voir §3).                                                                                                                                                                                                                                                                  |
| Examens à venir     | Liste et ajout                                                                                                                                  | Correct. Un titre est répété (« Examens à venir » ×2).                                                                                                                                                                                                                                                                                                          |
| Réviser             | Durée, lancement, conseils 3 jours (en double avec l'Accueil), principe de la forêt, niveau, séances                                            | Long : la règle de la forêt (arbres rares, séquoia au jour 21…) est très détaillée dès le premier écran.                                                                                                                                                                                                                                                        |
| Forêt               | Forêt vide, illustrée                                                                                                                           | Clair.                                                                                                                                                                                                                                                                                                                                                          |
| Social              | Amis en ligne, fil, liste, ajout par pseudo, ligue Bronze, notifications, duels, classement, puis « Plus : groupes, binôme, fiches »            | **Le binôme est caché dans un repli « Plus »** en bas de page. « Ligue Bronze », « Dernier jour », « palier Argent à 300 XP » sont de niche. Les états vides sont du texte seul.                                                                                                                                                                                |
| Groupes             | Création : nom, emoji, objectif hebdomadaire                                                                                                    | Correct, mais ouvert par défaut sur un formulaire.                                                                                                                                                                                                                                                                                                              |
| Profil              | Niveau, série, forêt, trophées, stats, réglages                                                                                                 | Une rangée « 0 1 2 … 9 jour » (compteur animé) est lue en vrac par les lecteurs d'écran.                                                                                                                                                                                                                                                                        |

## 2. Supprimer : ce qui existe déjà

| Objet             | Action serveur                                                                                                                                | RLS                                                    | Bouton dans l'UI                                     | Confirmation / annulation                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Note              | `deleteGrade(id)` (`academic/server/actions.ts`) : Zod, `requireUser`, `delete`                                                               | `grades: owner only` (for all, `user_id = auth.uid()`) | Corbeille dans la fiche matière (`subject-card.tsx`) | **Aucune** : suppression immédiate, sans annulation                                       |
| Matière (+ notes) | `deleteSubject(id)`. Les notes partent en `on delete cascade`, et `study_sessions`, `exams`, `calendar_events` passent à `subject_id = null`. | `subjects: owner only`                                 | « Supprimer » dans la fiche matière                  | Confirmation en ligne (« Supprime aussi ses N note(s), définitivement »), sans annulation |
| Relevé importé    | **Rien.** `importSubjects` crée des matières et des notes `label = "Importé d'un document"`. Aucun lot d'import n'est enregistré.             | —                                                      | —                                                    | —                                                                                         |
| Scénario          | `deleteScenario(id)`                                                                                                                          | owner only                                             | Oui                                                  | —                                                                                         |
| Compte            | `deleteMyAccount` (confirmation saisie)                                                                                                       | —                                                      | Profil > Mes données                                 | Oui                                                                                       |

Point d'attention : les scénarios stockent les matières dans `hypotheses jsonb`, sans clé étrangère. Supprimer une matière laisse donc des hypothèses qui pointent vers une matière disparue.

## 3. Ce qu'il faudra côté serveur (non codé)

1. **Annulation de quelques secondes.** Deux options possibles :
   - **Différer l'appel serveur :** l'UI retire tout de suite, et l'appel part à la fin du délai, ou à la fermeture de la page via `sendBeacon`.
     - Avantages : aucun changement de schéma.
     - Inconvénient : si l'onglet est tué, rien n'est supprimé.
   - **Suppression douce :** une colonne `deleted_at` sur `grades` et `subjects`, une restauration possible pendant 10 s, puis une purge.
     - Inconvénient : il faut une migration et adapter **toutes** les requêtes et la RLS (`deleted_at is null`).
   - **Recommandation :** différer l'appel serveur, plus simple et suffisant pour une annulation de quelques secondes.
2. **Supprimer mon relevé :**
   - **Nouvelle table `grade_imports`** : `id`, `user_id`, `file_name`, `created_at`.
     - RLS : `enable row level security`, policy `to authenticated` sur le propriétaire uniquement.
     - Colonne `import_id uuid null references grade_imports on delete cascade` sur `grades`, et aussi sur `subjects`, uniquement pour celles **créées** par l'import.
   - **`importSubjects`** crée le lot et marque ses lignes.
   - **Nouvelle action `deleteImport(id)`** : Zod, `requireUser`.
     - Elle supprime le lot ; les notes importées partent par cascade.
     - Elle garde les matières qui ont encore des notes ajoutées à la main.
   - **Décision à prendre (`DECISIONS.md`) :** supprimer aussi les matières créées par l'import si elles deviennent vides ?
   - **Imports déjà faits :** les notes existantes `label = "Importé d'un document"` n'ont pas de lot. Elles restent supprimables une par une.
3. **Nettoyer les scénarios** qui citent une matière supprimée : un trigger, ou un filtrage à la lecture.
4. **Nouveaux cas dans `scripts/test-rls.mjs` :**
   - Un autre utilisateur ne lit ni ne supprime le `grade_import` de quelqu'un d'autre, ni ses notes importées.
   - `deleteImport` ne touche pas les notes ajoutées à la main.
   - La cascade efface bien les notes importées, et seulement elles.
   - Un `import_id` qui pointe vers le lot d'un autre est refusé (clé composite `(import_id, user_id)`, comme `subject_id`).
5. **Binôme :**
   - **Déjà disponible :** série à deux (`buddy_streak`), rendez-vous (`set_buddy_meeting`), rejoindre une séance (`joinSession`).
   - **« Encourager en un geste »** : il faudra un nouveau type de notification `buddy_cheer`.
     - Réservé au binôme, avec une limite (par exemple 1 par heure).
     - Sans compteur visible.
     - Une fonction `security definer`, avec des cas RLS.
   - **« Défi du jour à deux »** (variante B) : c'est une nouvelle règle, à cadrer avant de la coder.
6. **Suivi mois par mois** (courbe des variantes B et C) : une requête qui calcule la moyenne à chaque fin de mois à partir de `graded_on`, selon la convention Revio. Pas de nouvelle table.

## 4. Les trois variantes

Le détail de chaque variante (ce qui change, ce qui quitte le premier plan, estimation) est affiché en tête de la page. Il est aussi dans `src/app/design-system/refonte/variants.ts`.

- **A · Boussole :**
  - L'objectif d'abord : un anneau de moyenne avec le repère de l'objectif, et « Vise 17,5 au prochain contrôle » par matière.
  - Le Binôme en grande carte Violet profond.
  - Réviser : l'anneau sert de chrono et l'arbre pousse au centre ; la forêt de la semaine juste à côté.
  - Estimation : 7 à 9 jours.
- **B · Terrain de jeu :**
  - Des tuiles colorées par matière, un bandeau dégradé, des célébrations.
  - Le Binôme en duo, avec flamme et défi du jour.
  - Réviser : grande carte violette, matière conseillée, durées avec l'arbre à gagner, arbre qui grandit pendant la séance, récolte avec confettis.
  - Forêt : jardin en grille, objectif d'heures de la semaine, arbres rares débloqués par la série.
  - Estimation : 10 à 12 jours.
- **C · Fil du jour :**
  - Une colonne : la courbe mensuelle, puis le fil des notes, et « Et si j'avais [14] en [Maths] ? » écrit comme une phrase.
  - Un bandeau Binôme épinglé.
  - Réviser : « Réviser [SVT] pendant [25 min] », une ligne de progression, la forêt en bandeau qui défile.
  - Estimation : 6 à 8 jours.

Le thème est commun aux trois variantes :

- **Clair :** fond `#FFFFFF` qui dérive vers `#EEF5FF`.
- **Sombre :** `#110C22` qui dérive vers `#0C1430`.
- **Couleurs de marque :** inchangées.
- **Contrastes :** mesurés dans la page et vérifiés par `theme.test.ts` (11 paires par thème, toutes ≥ 4,5:1).

## 5. Réviser et forêt

La section 3 de la page est présente dans les trois variantes. Les règles sont celles de Revio aujourd'hui (convention Revio) :

- **Arbre planté :** pousse dès 10 min, arbuste dès 25 min, arbre dès 45 min.
- **Arrêt avant la fin :** si tu arrêtes une séance prévue avant la fin, seul l'arbre en cours meurt ; ta forêt reste.
- **Arbres rares :** ils se débloquent avec la série (cerisier au jour 3, érable rouge au jour 7, séquoia au jour 21).

La séance est simulée et accélérée (1 seconde = 1 minute). Un bouton « +5 min (aperçu) » permet d'aller plus vite.

Côté serveur, rien de nouveau n'est nécessaire : tout cela existe déjà dans le Focus (séances, arbres, série).
Seule la « matière conseillée » est nouvelle : c'est la matière la plus loin de son objectif. Elle se calcule avec les données existantes et doit être affichée comme une convention Revio.

## 6. Variante B sur téléphone

- **Galerie :** `/design-system/refonte/telephone` montre 7 écrans dans des cadres de téléphone : première ouverture, Notes, Réviser, séance en cours, récolte, Forêt, Amis et binôme. Chaque cadre est une vraie page utilisable.
- **Plein écran :** `/design-system/refonte/telephone/app` affiche l'application en plein écran, à ouvrir directement sur un téléphone.
  - Barre du bas : Notes · **Réviser** (bouton central citron) · Forêt · Amis.
  - « Plus » (profil, trophées, classement, duels, groupes, réglages) est derrière l'avatar.
  - Pendant une séance, la barre disparaît (plein écran).

## Captures

Elles sont dans ce dossier : `{A,B,C}-{light,dark}-{390,1440}.jpg`. Les captures `dialog-*` et `undo-*` montrent la confirmation et la barre d'annulation.
Les captures de l'application mobile (émulation iPhone 15) sont dans `telephone/` : `app-<écran>-{light,dark}.jpg`, et la galerie dans `gallery-*.jpg`.
Elles ont été prises avec le mouvement réduit, pour figer l'état final des animations.
