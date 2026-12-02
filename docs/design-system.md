# Design system Revio : le design « Emploi du temps, Social, Notes »

Source : l'archive de design fournie par Charles (« Revio · Emploi du temps organique », « Social », « Notes »). Depuis **D-33**,
les couleurs et la typographie sont celles de ce design, **sauf le noir**, remplacé par le Violet profond `#332A8F`
(D-27). Cela remplace la palette de la charte bêta 01 (D-24). Le fond crème de la landing est conservé.

Les jetons sont dans `src/app/globals.css`, en clair (`:root`) et en sombre (`.dark`). Ils sont utilisables comme classes
Tailwind (`bg-revio-primary`, `bg-revio-deep`, `text-revio-social-text`…) et à travers les variables shadcn (`--primary`,
`--background`, `--ring`…). Les composants consomment ces jetons : aucune couleur écrite en dur, à part les couleurs des
matières choisies par l'utilisateur, le logo (dégradé du design) et la page de démonstration de la palette.

## Palette

| Couleur                 | Jeton                                                | Valeur                       | Usage                                                                                   |
| ----------------------- | ---------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------- |
| Violet Revio            | `--revio-primary` (`--primary`, `--brand`)           | `#7B2FF7`                    | boutons, liens, logo (texte blanc 5,85:1 ; en texte sur blanc 5,85:1)                   |
| (survol)                | `--revio-primary-hover` (`--brand-text`)             | `#5B1BC4`                    | survol, et **texte violet sur fond lavande** (7,9:1)                                    |
| Lavande                 | `--revio-primary-light` (`--secondary`)              | `#F6F1FF`                    | sélections, fonds légers, onglets                                                       |
| Violet profond          | `--revio-deep`                                       | `#332A8F` (sombre `#4A3DBB`) | **remplace le noir** : menu, onglet actif, pastille d'aujourd'hui, créneaux de révision |
| (sur le profond)        | `--revio-deep-soft`, `--revio-deep-text`             | `#4B3FA8`, `#CFC6E6`         | entrée active du menu ; texte atténué du menu                                           |
| Magenta                 | `--revio-social`                                     | `#E11D8F`                    | **décoration seulement** : la vague, le point « en révision », le trait « maintenant »  |
| (texte magenta)         | `--revio-social-text`                                | `#C0157A`                    | texte magenta et fonds portant du texte blanc (5,79:1)                                  |
| Rose doux               | `--revio-social-soft`                                | `#FDEAF5`                    | fonds roses (cours alternés, échéances)                                                 |
| Citron                  | `--revio-lime`                                       | `#C6F432`                    | XP, récompenses, progression : **en fond**, avec du texte sombre                        |
| Texte                   | `--revio-text`, `--revio-midnight`                   | `#1A1030`                    | titres et texte ; texte sur citron, rose, orange et vert                                |
| Gris du design          | `--revio-text-secondary`                             | `#6B6280`                    | petit texte gris (5,7:1 sur blanc)                                                      |
| (texte lisible)         | `--revio-text-readable` (`--muted-foreground`)       | `#574E6B`                    | texte secondaire (7,0:1 sur lavande)                                                    |
| Bordure                 | `--revio-border` (`--border`)                        | `#E7DDFB`                    | bordures et séparateurs (décoratifs)                                                    |
| Fond de l'app           | `--revio-cloud` (`--background`)                     | `#FFFFFF`                    | fond des pages (le design est sur blanc, avec deux formes douces)                       |
| Fond de la landing      | `--revio-landing`                                    | `#F8F8F3`                    | crème, inchangé                                                                         |
| Succès / série / erreur | `--revio-success`, `--revio-streak`, `--revio-error` | inchangés                    | hors design ; versions « texte » ci-dessous                                             |

Dégradé du design (`--revio-cta-gradient`, aussi `--revio-exam-gradient`) : `#7B2FF7` → `#A322D0` → `#C0157A`, pour les
grands boutons, les contrôles et les examens. Texte blanc dessus : 5,68:1 au minimum.

## Jetons ajoutés pour tenir le contraste

Le magenta du design `#E11D8F` fait 4,4:1 en texte sur blanc : il ne sert donc qu'en décoration, et le texte magenta (ou le
fond qui porte du texte blanc) utilise `--revio-social-text`. Le texte sur citron, rose, orange et vert reste sombre.

| Jeton                     | Clair     | Sombre    | Pourquoi                                                                  |
| ------------------------- | --------- | --------- | ------------------------------------------------------------------------- |
| `--revio-social-text`     | `#C0157A` | `#F58BC6` | `#E11D8F` en texte sur blanc fait 4,4:1                                   |
| `--revio-streak-text`     | `#B45309` | `#F59E0B` | `#F59E0B` en texte sur blanc fait 2,15:1                                  |
| `--revio-success-text`    | `#15803D` | `#4ADE80` | `#22C55E` en texte sur blanc fait 2,28:1                                  |
| `--destructive`           | `#DC2626` | `#FCA5A5` | `#EF4444` en texte sur blanc fait 3,76:1                                  |
| `--revio-primary-on-dark` | —         | `#A99BFF` | `#7B2FF7` en texte sur `#20202C` est trop faible ; ce violet fait 6,76:1  |
| `--input` (bordure champ) | `#8A80A6` | `#76738D` | la bordure du design `#E7DDFB` ne ferait que 1,3:1 (WCAG 1.4.11) : 3,67:1 |

## Typographie et formes

- **Space Grotesk** (SIL OFL) pour les titres, les chiffres et les grands boutons, en gras (700 ; 600 pour les boutons) ;
  **Inter** (SIL OFL) pour le texte courant. Les deux sont auto-hébergées par `next/font` : aucun appel à Google quand on visite
  le site. `font-heading` = Space Grotesk. Chiffres tabulaires (`tabular-nums`).
- Titre de page : Space Grotesk 700, **30 px sur mobile, 40 px dès 768 px**, `letter-spacing -0.03em`, petite ligne grise
  au-dessus, vague magenta en dessous (`PageHeader`, `WavyUnderline`). Alignés à gauche.
- **Coins irréguliers** du design : boutons `26px 18px 24px 20px / 20px 26px 18px 24px` (ronds pour les boutons icône),
  champs `22px 16px 20px 18px / 18px 22px 16px 20px`, cartes `28px 24px 26px 22px / 22px 28px 24px 26px`, menu
  `40px 30px 44px 34px / 34px 42px 30px 40px`, barre mobile `30px 24px 28px 26px / 26px 30px 24px 28px`.
- **Boutons plats** (D-33 ; ils étaient « 3D » avant) : `default` violet, `gradient` violet-magenta, `deep` violet profond,
  `outline` (bordure lavande), `dashed` (pointillé violet), `secondary`, `reward` (citron). Pas de bord bas ni de
  descente : à l'appui le bouton rétrécit de 2 %. Hauteurs : 48 px (défaut et `lg`), 56 px (`xl`), 44 px (icône).
- Champs : 48 px de haut, texte aligné à gauche, 15 px.
- Ombres légères. Mouvement : 150 ms (`--dur-micro`) à 250 ms (`--dur-base`) ; tout est coupé avec `prefers-reduced-motion`.
- Icônes Lucide (contour, 2 px).
- **Menu** : sur ordinateur, panneau flottant Violet profond à gauche (logo à anneau, entrées, sous-pages de Notes sur une
  ligne verticale, bouton « Réviser maintenant » en dégradé, puis le profil, la barre d'XP et les actions du compte) ; sur
  mobile, barre flottante Violet profond avec le bouton éclair en relief au milieu. Le menu **en haut** reste le choix par
  défaut (D-29) et l'ordre est Accueil, Notes, Social (D-31, Agenda retiré de la barre par D-63) ; la barre latérale se choisit dans Profil > Apparence.

## Mode sombre

Fond `#14141E`, surfaces `#20202C`, bordures `#303041`, texte `#F4F2FB`, texte secondaire `#A09EB3`, lavande `#332952`. Les
boutons restent violets avec du texte blanc ; le violet **en texte** devient `#A99BFF` ; le Violet profond passe à `#4A3DBB`.
La landing suit le fond sombre (`--revio-landing` vaut `#14141E`). Le design lui-même n'a pas de mode sombre : celui-ci est
une adaptation.

## Style organique

- **Cartes organiques** (`OrganicCard`, classe `.organic-card`) : coins généreux et irréguliers qui changent lentement de
  forme (14 s), halo en dégradé qui pulse (6 s). Seules la forme et les couleurs bougent ; le contenu ne se déplace jamais.
  Tons : `default`, `primary`, `deep` (Violet profond), `exam` (dégradé).
- **Formes de fond** (`PageBlobs`) : deux grandes formes douces (lavande en haut à droite, rose en bas à gauche), placées
  comme dans le design, décoratives.
- **Grille de choix** (`ChoiceGrid`) : grandes cases de 56 px au moins, groupe de boutons radio (flèches, Début, Fin),
  case choisie en violet avec une coche.
- **Mouvement** : toute animation continue s'arrête avec `prefers-reduced-motion` **ou** avec le réglage « Réduire les
  animations » (Profil > Apparence, enregistré sur l'appareil, appliqué avant le premier affichage), qui permet à chacun
  d'arrêter un mouvement de plus de 5 secondes (WCAG 2.2.2).
- **Alignement** : le contenu est aligné à gauche, comme le design (en-têtes de page, cartes, champs). Les écrans qui n'ont
  pas de maquette (Accueil, Focus, onboarding) gardent leurs blocs centrés.

## Contrastes mesurés (WCAG 2.x, calcul à partir des valeurs de `globals.css`)

Texte : 4,5:1 minimum. Éléments non textuels (bordure de champ, anneau de focus, barres) : 3:1. Audit axe-core (WCAG 2.2 AA)
des écrans connectés (13 pages, menu à gauche et en haut, mobile et ordinateur, clair et sombre) et des pages publiques :
**0 violation**.

| Thème  | Paire                                            | Couleurs              | Ratio | Minimum | Résultat                                 |
| ------ | ------------------------------------------------ | --------------------- | ----- | ------- | ---------------------------------------- |
| clair  | texte sur le fond de l'app                       | `#1a1030` / `#ffffff` | 18,09 | 4,5     | ✅                                       |
| clair  | texte sur le fond de la landing                  | `#1a1030` / `#f8f8f3` | 16,98 | 4,5     | ✅                                       |
| clair  | texte sur bouton principal (violet)              | `#ffffff` / `#7b2ff7` | 5,85  | 4,5     | ✅                                       |
| clair  | violet texte / lien sur le fond                  | `#7b2ff7` / `#ffffff` | 5,85  | 4,5     | ✅                                       |
| clair  | violet texte / lien sur fond lavande             | `#5b1bc4` / `#f6f1ff` | 7,9   | 4,5     | ✅                                       |
| clair  | texte secondaire (lisible) sur fond lavande      | `#574e6b` / `#f6f1ff` | 7,0   | 4,5     | ✅                                       |
| clair  | petit texte gris du design sur le fond           | `#6b6280` / `#ffffff` | 5,7   | 4,5     | ✅                                       |
| clair  | petit texte gris du design sur fond lavande      | `#6b6280` / `#f6f1ff` | 5,14  | 4,5     | ✅                                       |
| clair  | texte blanc sur magenta foncé (badges, boutons)  | `#ffffff` / `#c0157a` | 5,79  | 4,5     | ✅                                       |
| clair  | magenta foncé texte sur le fond                  | `#c0157a` / `#ffffff` | 5,79  | 4,5     | ✅                                       |
| clair  | magenta foncé texte sur rose doux                | `#c0157a` / `#fdeaf5` | 5,03  | 4,5     | ✅                                       |
| clair  | magenta du design `#E11D8F` en texte sur le fond | `#e11d8f` / `#ffffff` | 4,4   | 4,5     | ⛔ décoration seulement, jamais du texte |
| clair  | texte sur citron                                 | `#1a1030` / `#c6f432` | 14,12 | 4,5     | ✅                                       |
| clair  | texte blanc sur violet profond                   | `#ffffff` / `#332a8f` | 11,24 | 4,5     | ✅                                       |
| clair  | texte du menu (lavande) sur violet profond       | `#cfc6e6` / `#332a8f` | 6,89  | 4,5     | ✅                                       |
| clair  | texte blanc sur l'entrée active du menu          | `#ffffff` / `#4b3fa8` | 8,15  | 4,5     | ✅                                       |
| clair  | texte du menu sur l'entrée active                | `#cfc6e6` / `#4b3fa8` | 5,0   | 4,5     | ✅                                       |
| clair  | texte blanc sur le dégradé, côté violet          | `#ffffff` / `#7b2ff7` | 5,85  | 4,5     | ✅                                       |
| clair  | texte blanc sur le dégradé, milieu               | `#ffffff` / `#a322d0` | 5,68  | 4,5     | ✅                                       |
| clair  | texte blanc sur le dégradé, côté magenta         | `#ffffff` / `#c0157a` | 5,79  | 4,5     | ✅                                       |
| clair  | bordure des champs sur le fond                   | `#8a80a6` / `#ffffff` | 3,67  | 3       | ✅                                       |
| sombre | texte sur le fond                                | `#f4f2fb` / `#14141e` | 16,49 | 4,5     | ✅                                       |
| sombre | texte sur carte                                  | `#f4f2fb` / `#20202c` | 14,52 | 4,5     | ✅                                       |
| sombre | texte blanc sur bouton principal                 | `#ffffff` / `#7b2ff7` | 5,85  | 4,5     | ✅                                       |
| sombre | violet texte sur carte                           | `#a99bff` / `#20202c` | 6,76  | 4,5     | ✅                                       |
| sombre | rose texte sur carte                             | `#f58bc6` / `#20202c` | 7,2   | 4,5     | ✅                                       |
| sombre | texte sombre sur rose clair (badges)             | `#1a1030` / `#f58bc6` | 8,09  | 4,5     | ✅                                       |
| sombre | texte blanc sur violet profond                   | `#ffffff` / `#4a3dbb` | 7,85  | 4,5     | ✅                                       |
| sombre | texte du menu sur violet profond                 | `#cfc6e6` / `#4a3dbb` | 4,81  | 4,5     | ✅                                       |
| sombre | texte blanc sur l'entrée active du menu          | `#ffffff` / `#5d4fc9` | 6,13  | 4,5     | ✅                                       |
| sombre | bordure des champs sur carte                     | `#76738d` / `#20202c` | 3,53  | 3       | ✅                                       |

## Composants (`src/components/revio/`)

Page de démonstration : **`/design-system`** (publique, non indexée, données d'exemple de `src/lib/mock/revio-demo.ts`).
Règles communes : vrais `<button>` et `<a>`, noms accessibles, cibles de 44 px, jetons du thème (clair et sombre),
icônes Lucide uniquement, `prefers-reduced-motion` respecté (fondu au lieu du mouvement, aucune célébration).

| Composant                       | Rôle                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `RevioRing`                     | anneau violet sur piste Soft Purple : `progress` (gain en citron) et `presence` (point vert)     |
| `AvatarPresence`, `PresenceRow` | « En révision maintenant »                                                                       |
| `XpBar`, `AnimatedNumber`       | niveau, barre avec gain lime, chiffres qui glissent                                              |
| `RevioStreakCard`               | série sur carte blanche, flamme orange, 7 jours (joker violet, aujourd'hui en pointillés)        |
| `QuestList`                     | 3 quêtes ; confettis à la 3ᵉ, **une fois par jour** (`claimDaily`)                               |
| `KudosButton`, `ReactionBar`    | encouragement (**un par jour et par ami**, **aucun compteur**) et 4 réactions                    |
| `SharedSheetCard`               | fiche partagée présentée comme un post                                                           |
| `LiveActivityFeed`              | 3 entrées au plus, les anciennes pâlissent par la couleur (jamais par l'opacité : contraste)     |
| `LeagueTable`                   | ~30 élèves, réordonnancement animé, badge « ▲ N »                                                |
| `BuddyBeam`                     | binôme et « série à deux »                                                                       |
| `FlashcardStack`                | pile : tap pour retourner, glisser, **toujours deux boutons équivalents**                        |
| `FocusTimer`                    | carte blanche, anneau violet, bandeau citron « +XP », libellé « Focus » / « Pause »              |
| `RevioSubjectCard`, `BadgeCard` | matière (anneau, fiches, échéance) ; badge en trois raretés écrites                              |
| `MobileDock`, `DesktopSidebar`  | navigation (barre du bas sous 768 px, barre latérale blanche au-dessus) ; `aria-current`         |
| `RevioLogo`, `StatCard`         | logo « revio. » (texte, point violet ou citron en sombre) ; chiffre + libellé du tableau de bord |

Les noms `RevioStreakCard` et `RevioSubjectCard` évitent la collision avec les composants `StreakCard` (gamification)
et `SubjectCard` (academic). La logique pure (géométrie des anneaux, classement, règles « une fois par jour ») est dans
`logic.ts`, testée dans `logic.test.ts`. Aucun composant n'appelle le serveur.

## Dans l'application

- **Coque** (`src/components/layout/app-shell.tsx`, `main-nav.tsx`, `nav-items.ts`) : `DesktopSidebar` blanche dès 768 px,
  avec les entrées de la charte sur des routes qui existent déjà : Accueil, Mon agenda, Focus, Statistiques
  (`/profil/statistiques`), Mes amis (`/social`), Classement (`/social/classement`), Mon profil. L'entrée active est sur
  Soft Purple ; une sous-page appartient à l'entrée la plus précise (`activeNavHref`, testé). En dessous de 768 px :
  en-tête avec le logo et `MobileDock` en barre inférieure (Accueil, Agenda, « Réviser » au milieu, Amis, Profil).
  **Écart assumé** : la charte écrit « Ma ligue » ; la page existante est un classement hebdomadaire entre amis,
  d'où le libellé « Classement ». Les ligues (divisions, podium) n'existent pas dans le produit.
- **Écrans réels restylés, données inchangées** : Profil (carte de niveau violette avec barre citron, carte de série
  blanche à flamme orange, `StatCard`), Statistiques (`StatCard`), Social (« Bravo » en Social Pink, présence en violet
  avec point vert), Focus (séance sur carte blanche, anneau violet, boutons de la charte).
- **Landing** : fond crème, hero de la charte (« Moins de stress. Plus de progrès. »), boutons « Rejoindre la bêta »
  (inscription) et « Explorer la démo » (`/demo`), bandeau « Planifie ✦ Révise ✦ Gagne de l'XP ✦ Recommence ».
  Le titre vient de la charte : ce n'est pas un slogan validé pour une mise en ligne publique.
- **Aperçu** (`/apercu`, derrière la connexion) : les mêmes écrans de démonstration, aux couleurs de la charte.

## Licences

Uniquement des sources gratuites autorisant l'usage commercial, textes complets dans `THIRD_PARTY_NOTICES.md`.
Pas d'Aceternity UI (licence interdisant de redistribuer le code), pas de code AGPLv3, pas de version Pro.
En tête de chaque composant copié ou adapté : `// Source : <bibliothèque> — <nom du composant> · Licence <X> · adapté pour Revio`.

## Maquettes

- `design/charte-beta-01.pdf` : la charte de référence (7 pages). Ses maquettes sont des reproductions statiques avec des
  données fictives ; les règles d'XP, de ligues et de confidentialité qu'elles montrent ne sont pas des règles du produit.
- `design/revio-adn/` : les maquettes de l'ancienne direction, gardées pour l'historique (elles ne font plus référence).

## Violet profond (D-27) : le noir n'est plus une surface

| Jeton                   | Valeur claire            | Valeur sombre | Usage                                                      | Contraste du texte blanc                          |
| ----------------------- | ------------------------ | ------------- | ---------------------------------------------------------- | ------------------------------------------------- |
| `--revio-deep`          | `#332A8F`                | `#4A3DBB`     | onglet actif, pastille d'aujourd'hui, créneaux de révision | 11,24:1 (clair), 7,85:1 (sombre)                  |
| `--revio-exam-gradient` | `#6950EE` vers `#C2185B` | idem          | contrôles, examens, décompte                               | 5,27:1 au minimum (le côté violet, le plus clair) |

Le noir `--revio-midnight` reste la couleur du **texte** sur les remplissages citron, rose, orange et vert. Mesures faites
avec la formule de luminance relative de WCAG 2.2.
