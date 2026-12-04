# Module `academic` — Responsable : Stan

Matières, notes, coefficients, moyenne pondérée, simulation, matières prioritaires.
Tables : `subjects`, `grades` (privées, propriétaire uniquement).

État : domaine pur testé (moyennes, groupes UE/semestre, simulateur, priorités, tableau de bord). Migration `20261125010000_academic_module.sql`. Écrans sur l'onglet Accueil : tableau de bord, matières, notes (ajout/édition/suppression), examens, objectif, simulateur « quelle note me faut-il », import d'un modèle d'exemple. Server Actions validées par Zod (`schemas.ts`), `requireUser()` partout. Testé sur le faux serveur local (`e2e/academic.spec.ts`, `E2E_CONNECTED=1`), pas encore sur un vrai Supabase (S-03).
Règle : la convention de calcul est générique, jamais présentée comme officielle d'un établissement.

## Où sont les écrans (D-27)

Les écrans de notes ont quitté l'Accueil pour la catégorie **Notes** du menu : `/notes` (Mes notes : moyenne, prochain examen,
matières, priorités, examens), `/notes/simulateur` (simulateur et scénarios), `/notes/temps` (répartir mon temps),
`/notes/importer` (importer un relevé, ajouter une matière). Aucune règle de calcul ne change : seuls l'emplacement et
l'habillage (violet profond, cartes teintées, frise des examens) sont nouveaux. L'Accueil garde une carte « Mes notes » qui
mène à `/notes`. Toujours affiché : les moyennes suivent la **convention Revio**, pas la règle officielle d'un établissement.

## Écrans exacts du design (D-37)

Apparence de l'archive « Notes » (web et téléphone), couleurs de D-33. Détail :

- **Mes notes** : moyenne générale (une décimale, convention Revio), courbe et « +0,4 depuis le 1er novembre » calculés à partir
  des **notes datées** (`domain/overview.ts`, `overallTrend` : moyenne après chaque date), « Mention Bien à 0,2 pt » (repères du
  bac 12 / 14 / 16, indicatif), prochain examen, liens, tableau des matières (barre d'objectif = moyenne ÷ objectif de la
  matière, à défaut l'objectif général), « à travailler » = la moyenne la plus basse sous l'objectif (`focus-subject.ts`).
  Les priorités affichent des **minutes suggérées pour aujourd'hui** : l'objectif quotidien réparti selon les priorités
  (`allocateStudyTime`). **Depuis D-74**, la même page sur tous les écrans : moyenne (la carte mène à `/notes/matieres`, qui
  liste toutes les matières), « Quelle note viser ? », deux tuiles (Matières et notes, Examens à venir) ; plus de
  « À réviser en priorité » ni de tableau web.
- **Matière** : colonne `subjects.kind` (spécialité, tronc commun, option ; migration `20261129110000_subject_kind.sql`,
  informatif, aucun calcul), couleur `subjects.color` (une des quatre du design) utilisée par l'**agenda** pour peindre les cours.
- **Simulateur** : glisser la note du prochain contrôle (coefficient 1, sur 20) ; moyennes de la matière et générale, mention
  suivante ; « Enregistrer comme scénario ». L'ancien « quelle note me faut-il » reste, replié.
- **Scénarios** : piste de 10 à 18 avec la moyenne d'aujourd'hui et celle de chaque scénario **enregistré** (hypothèses de
  notes, `projectScenario`) ; pas de « rythmes de révision » prévisionnels : Revio ne sait pas combien de points une heure de
  travail fait gagner.
- **Répartir mon temps** : minutes par matière (départ = priorités, objectif = objectif quotidien × 7), − / + par quart d'heure,
  aperçu de la semaine (`domain/week-plan.ts`, conventions : 8 h–21 h, 3 h par jour au plus, après le dernier cours, jamais sur
  un cours ni dans le passé, dimanche = repos), « Placer dans mon emploi du temps » (`server/plan-actions.ts` : événements
  « révision », sans doublon si on appuie deux fois).
- **Importer · ajouter** : zone de dépôt, « Prendre une photo », tableau de vérification (Lu / À vérifier) ; la logique de lecture
  (D-34, D-35) n'a pas changé. Le formulaire d'ajout crée aussi le prochain examen s'il est donné.

**Affichés « Bientôt » ou avec des exemples, sans fond** (`components/soon.tsx`, boutons éteints) :
« Appliquer le scénario réaliste » et les 3 rythmes de révision. Le fond est décrit dans `docs/SOON-BACKEND.md`. La bascule
Trimestre / Année, « Envoyer depuis mon téléphone » et « À réviser en priorité » (avec « Réviser N min ce soir ») sont retirés
(D-74).

## Import de relevés (D-34, D-35, D-41)

`document-parser.ts` lit un relevé (PDF, photo lue par l'OCR, texte collé, CSV) et **propose** des matières, des coefficients et des
notes : l'utilisateur vérifie tout avant l'ajout. Règles : un en-tête de tableau donne l'ordre des nombres (sinon, jamais de
coefficient deviné quand il y a plus de deux nombres) ; on prend la note de l'élève, pas la moyenne de la classe ; les codes de cours,
CM/TD/TP et les UE sont écartés ; un nom inconnu mais structuré est proposé avec une note. Détails : `docs/SUBJECTS.md`, D-41.
Module à Stan : revu et modifié par Charles à sa demande.

## Simulateur et scénarios (D-42)

Matières du simulateur en grille de tuiles (boutons radio natifs). Scénarios : cartes de **propositions** (`domain/proposals.ts`, `components/proposal-cards.tsx`) : la
note à obtenir pour l'objectif et trois « et si » pour la matière prioritaire, puis les scénarios enregistrés en cartes, puis les exemples (rythmes, marqués).
Rien n'est prévu sur ce que la révision rapportera. `?matiere=<id>&note=<n>` préremplit le simulateur.

**« Prêt à X % » (D-60)** : convention Revio de temps révisé / temps conseillé (`domain/exam-readiness.ts`, `server/readiness.ts`).
