# Module `landing` — Responsable : Charles

Page d'accueil publique (`src/app/page.tsx`). Aucun appel serveur, aucun appel à Supabase.

## Hiérarchie de la page

L'usage premier de Revio passe avant le reste : **calculer sa moyenne et la note à viser**. Ordre : hero avec exemple
de note à viser, section Notes (`#notes`), puis en second plan les autres piliers (`#piliers`), les aperçus, la FAQ et
le bandeau final. La page ne promet que ce que fait le simulateur de l'app : **une seule** prochaine évaluation,
convention Revio, ni compensation ni note éliminatoire, aucune garantie de valider l'année.

## Ce qui est statique et ce qui est interactif

- **Statique (rendu serveur)** : en-tête, texte du hero et bandeau « Saisis tes notes ✦ Vois ta moyenne ✦ Vise la
  bonne note ✦ Révise », étapes de la section Notes, FAQ, bandeau final, pied de page, aperçus (`preview.tsx`).
- **Îlots interactifs (JavaScript client)** : `target-demo.tsx` (hero : objectif 10, 11 ou 12 → note à viser,
  calculée par `academic/domain`), la note simulée de la section Notes (`GradeSimulator`), `pillars.tsx` (grille des
  autres piliers), `reveal.tsx` et `xp-count.tsx`. La démo complète est sur `/demo`.

## Données de démo

Toutes dans `demo-data.ts` (inventées, aucune vraie XP calculée par le serveur). Les niveaux, les paliers de série et
les règles d'XP sont **lus dans le moteur** (`gamification/domain`) : la démo ne peut pas s'en écarter ; un test
(`demo-data.test.ts`) le garantit (Challenger à 4 280 XP, 64 % vers Expert, 720 XP manquants, +115 XP = 65 min + 50
d'objectif du jour).

## Les piliers (`pillars.tsx`)

Une grille de quatre cases, sous les notes : Rester motivé · XP, Rester motivé · Série, Amis, S'organiser. Chaque
case porte le nom de son pilier et son statut (« En construction », « Bientôt »), et a ses propres boutons
(`pillar-demos.tsx`) : séance de 25 min qui rapporte +25 XP (niveaux de `gamification/domain`, le citron seulement
pour l'XP), jour de série à valider, bravo à un ami (un par ami, aucun compteur), séances de la semaine à cocher.
Quand la grille arrive à l'écran, une seule fois : l'XP monte, la série s'allume jour après jour, les amis passent
« en révision »
(`use-in-view-once.ts`). Avec `prefers-reduced-motion`, l'état final s'affiche directement. Textes et statuts des
piliers : `pillars-content.tsx`.

## Style (D-106, couleurs réduites par D-114)

`landing.css` (importé par la page d'accueil et par `auth-shell.tsx`) reprend le style de l'application, avec moins de
couleurs (D-114) : une seule teinte, le violet, plus le blanc, et le citron réservé à l'XP et aux boutons d'appel.
On y trouve :

- le fond blanc → lavande très pâle ;
- les cartes en dégradé violet (sans rose ni bleu) ;
- le citron pour les récompenses et les appels principaux ;
- les tuiles des matières en deux tons, lavande et blanc (`calm-hue.ts` ; l'application garde `tileHue`) ;
- les titres en violet clair → foncé, avec le mot coloré souligné quand la section arrive ;
- les apparitions au défilement, en fondu et en cascade.

Les pièces animées sont dans `motion.tsx`, `page-glow.tsx` et `landing.css` :

- le titre du hero qui arrive mot par mot (la carte d'exemple, interactive, reste immobile) ;
- `PageGlow` : des halos violets qui dérivent derrière toute la page ;
- deux bandes de matières, une dans chaque sens ;
- les barres du graphique qui poussent, la FAQ qui arrive en cascade, la lumière qui tourne autour de l'appel final ;

- `LandingSky` : taches de couleur qui dérivent et autocollants qui flottent en suivant un peu la souris ;
- `Tilt` : carte qui s'incline vers la souris ;
- `useBurst` : confettis ;
- `ScrollProgress` : barre de lecture en haut de page ;
- `MotionToggle` : le bouton de pause ;
- `MockChip` : « Données d'exemple » lisible sur une carte colorée.

Les démos interactives :

- `target-demo.tsx` : la note à viser ;
- `pillar-demos.tsx` : les piliers ;
- `forest-demo.tsx` : une matière et une durée, l'arbre pousse, on le plante ;
- `auth-showcase.tsx` : sur la connexion, toucher une matière donne sa note à viser.

Les pages de connexion (`/connexion`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe`) utilisent `AuthShell`.

## Règles de contenu

Aucun slogan officiel (le titre du hero est **provisoire**), aucun témoignage, aucun nombre d'utilisateurs, **aucun
tarif** (aucune offre payante, D-25) ; les fonctions non livrées portent « En construction » ou
« Bientôt » ; les aperçus sont illustratifs (données inventées, `MockBadge`). Pas de pages légales (mentions,
confidentialité) : à ajouter avant l'ouverture au public.

## Accessibilité et mouvement

- **Ce qui boucle** se met en pause avec le bouton « Mettre les animations en pause » de l'en-tête (WCAG 2.2.2), et le choix est retenu sur l'appareil. Cela concerne le ciel, les autocollants, les reflets des titres, le défilé des matières, l'éclat des boutons et l'arbre qui se balance.
- **Avec `prefers-reduced-motion`**, rien ne boucle, rien ne flotte et rien ne suit la souris. Les états finaux s'affichent directement (tests e2e).
- **Décoratif :** les animations sont `aria-hidden`, et les textes gardent leurs contrastes (axe sans violation, en clair et en sombre).
- **Piliers :** vrais boutons de 44 px au moins, état en `aria-pressed`, résultats annoncés (`aria-live`), graphiques décoratifs doublés d'un texte.
- **Anciennes adresses :** les adresses des vues de démo (`/#serie`, `/#progression-xp`…) n'ouvrent plus rien ; la page s'affiche normalement.
