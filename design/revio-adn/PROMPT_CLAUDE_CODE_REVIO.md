# Prompt — Intégrer le design Revio dans le projet

> À coller dans Claude Code, depuis la racine du dépôt Revio.
> Avant de lancer : exporte le canevas « Revio — ADN d'interface » (Partager › Exporter › projet .zip) et décompresse-le dans `design/revio-adn/` à la racine du dépôt.

---

Tu vas intégrer le nouveau design de **Revio** dans ce projet. Revio est une application de révision pour lycéens et étudiants, avec un réseau social et de la gamification.

## 0. Avant de coder

1. Explore le dépôt et identifie la stack : framework (Next.js, Vite…), version de React, Tailwind (v3 ou v4), présence de shadcn/ui, routing, structure des dossiers, gestionnaire de paquets.
2. Lis les maquettes de référence dans `design/revio-adn/`. Ce sont des fichiers `.dc.html` statiques, à utiliser comme **référence visuelle uniquement** : on ne copie pas leur code tel quel.
   - `Fusion-00-Systeme.dc.html` : design system unifié (**source de vérité**)
   - `Fusion-01-Accueil.dc.html`, `Fusion-02-Fil.dc.html`, `Fusion-03-Focus.dc.html`, `Fusion-04-Progression.dc.html`, `Fusion-05-Fiches.dc.html` : écrans mobiles (390 px)
   - `Web-01-Accueil.dc.html` : accueil web desktop responsive
   - `Licences.dc.html` : règles de licences
   - les fichiers `Idees-*` et `Live-*` : explorations, à utiliser seulement en complément
3. **Rends-moi un plan court avant toute modification** : fichiers créés ou modifiés, dépendances à ajouter, ordre des étapes. Attends ma validation.

Si la stack diffère de ce que suppose ce prompt (Next.js + Tailwind + shadcn/ui), adapte les instructions et dis-moi ce que tu as changé.

## 1. Tokens du design system

Crée les variables CSS dans le fichier global (ex. `app/globals.css`), puis mappe-les dans le thème Tailwind et dans les variables attendues par shadcn/ui (`--primary`, `--background`, `--ring`…).

```css
:root {
  /* Couleurs */
  --revio-violet: #7B2FF7;        /* actions, liens, primaire (5,9:1 sur blanc) */
  --revio-violet-hover: #5B1BC4;
  --revio-magenta: #E11D8F;       /* présence « live », kudos, série — en FOND uniquement */
  --revio-magenta-text: #C0157A;  /* magenta pour du texte sur blanc (5,8:1) */
  --revio-xp: #C6F432;            /* lime : uniquement les gains d'XP, toujours sous texte encre */
  --revio-ink: #1A1030;           /* texte, fonds sombres (dock, focus, cartes série) */
  --revio-ink-2: #261A40;         /* surface sur fond encre */
  --revio-ink-3: #3A2D55;         /* bordures / état actif sur fond encre */
  --revio-white: #FFFFFF;
  --revio-lilac: #F6F1FF;         /* zones secondaires */
  --revio-border: #E7DDFB;
  --revio-grid: #F1EAFD;          /* lignes de la grille « petits carreaux » */
  --revio-muted: #6B6280;         /* texte secondaire */
  --revio-muted-on-ink: #CFC6E6;
  --revio-gradient: linear-gradient(90deg, #7B2FF7 0%, #B024D6 50%, #E11D8F 100%);

  /* Formes */
  --radius-sm: 8px;   /* champs */
  --radius-md: 14px;  /* cartes */
  --radius-lg: 24px;  /* panneaux */
  --radius-pill: 999px;

  /* Mouvement */
  --dur-micro: 150ms;
  --dur-base: 300ms;
}
```

**Règles d'usage, non négociables :**
- Répartition visée : environ 70 % de blanc, 20 % de violet et d'encre, 8 % de dégradé, 2 % de lime.
- Le **dégradé** est réservé à trois usages : la présence des amis (anneaux « en direct »), les kudos et célébrations, et le bouton central « Réviser ».
- Le **lime** ne sert qu'aux gains d'XP (badge « +40 XP », bout de barre ou d'anneau). Il est toujours sous du texte encre, jamais en texte.
- Le **magenta** ne s'utilise jamais en texte sur blanc. Pour du texte, utilise `--revio-magenta-text`.
- Fond des écrans : blanc avec la grille « petits carreaux » de 24 px en `--revio-grid`, et un dégradé de fondu pour ne pas gêner la lecture.

**Typographie :**
- Titres et chiffres : **Space Grotesk** 600–700.
- Texte : **Inter** 400–600.
- Les deux polices sont sous licence SIL OFL. Charge-les avec `next/font/google` pour qu'elles soient auto-hébergées au build (aucun appel externe à l'exécution), ou bien avec `@fontsource`.
- Utilise des chiffres tabulaires (`font-variant-numeric: tabular-nums`) pour l'XP, les minuteurs et les classements.

## 2. Règles de licences (obligatoires)

N'utilise que des composants **gratuits et autorisés en usage commercial**. Vérifie le fichier LICENSE de chaque dépôt au moment de copier un composant.

| Source | Licence | Remarque |
|---|---|---|
| shadcn/ui | MIT | base de tous les composants |
| Magic UI | MIT | **Magic UI Pro interdit** |
| Animate UI | MIT | en bêta : fige la version copiée |
| Motion Primitives | MIT | |
| Motion (`motion`) | MIT | **Motion+ interdit** |
| React Bits | MIT + Commons Clause | autorisé dans l'app ; interdit de revendre les composants ; **React Bits Pro interdit** |
| Origin UI | MIT (legacy uniquement) | ne prends **pas** de code du dépôt coss.com, qui est sous AGPLv3 par défaut |
| uiverse.io | MIT | crédite l'auteur en commentaire |
| Lucide (`lucide-react`) | ISC | seule famille d'icônes autorisée |
| canvas-confetti | ISC | dépendance du composant Confetti de Magic UI |

- **Aceternity UI : ne l'utilise pas** pour cette intégration. Sa licence interdit de redistribuer le code source, ce qui poserait problème si le dépôt devient public.
- Aucun template payant, aucune API graphique payante, aucune dépendance par abonnement.
- En tête de chaque composant copié ou adapté, ajoute :
  `// Source : <bibliothèque> — <nom du composant> · Licence <X> · adapté pour Revio`
- Crée ou complète `THIRD_PARTY_NOTICES.md` à la racine avec le texte complet de chaque licence (MIT, ISC, Commons Clause, OFL).
- Pour installer, utilise le CLI shadcn et les registres officiels de chaque bibliothèque, en suivant leur documentation actuelle. N'invente pas d'URL de registre.
- **Harmonise chaque composant importé** : remplace ses couleurs codées en dur par les tokens Revio, ses rayons par `--radius-*` et ses icônes par Lucide.

## 3. Composants à créer

Range-les dans `components/revio/`, en TypeScript, chacun avec des props typées.

1. **`RevioRing`** : c'est le signe central du design, à soigner en priorité. SVG avec deux variantes :
   - `variant="progress"` : trait violet et dernier segment lime (le gain récent), avec le pourcentage au centre.
   - `variant="presence"` : trait en dégradé violet → magenta autour d'un avatar, avec un point magenta « en direct ».
   - Props : `value`, `size`, `stroke`, `gainValue?`, `live?`, `children`.
   - Inspiration : Magic UI *Animated Circular Progress Bar*.
2. **`AvatarPresence`** et **`PresenceRow`** : la rangée « En révision maintenant » (anneau de présence, prénom, matière, durée de la session). Inspiration : Magic UI *Avatar Circles*.
3. **`XpBar`** : niveau, barre violette avec segment lime pour le dernier gain, chiffres qui glissent. Inspiration : Motion Primitives *Sliding Number*, shadcn *Progress*.
4. **`StreakCard`** : fond encre, flamme magenta, 7 jours de la semaine. Le jour sauvé par un joker s'affiche en violet, aujourd'hui en pointillés. Inspiration : Magic UI *Number Ticker*.
5. **`QuestList`** : 3 quêtes avec case animée, mini-barre de progression et récompense XP. Confettis à la 3e quête, **une fois par jour**. Inspiration : Animate UI *Checkbox*, Magic UI *Confetti*.
6. **`KudosButton`** : pilule en dégradé qui fait éclater des particules violettes, magenta et blanches. Inspiration : Magic UI *Cool Mode*. Le compteur de kudos reste **privé**.
7. **`ReactionBar`** : 4 réactions en icônes Lucide (Flame, Zap, Heart, Award), qui s'ouvrent par appui long ou au survol. L'icône active grossit avec un effet ressort.
8. **`SharedSheetCard`** : la fiche partagée affichée comme un post (auteur, badge +XP, aperçu sur fond grille, compteur « révisée par N amis », bouton « Réviser »).
9. **`LiveActivityFeed`** : 3 entrées maximum, les nouvelles arrivent par le bas et les anciennes pâlissent. Inspiration : Magic UI *Animated List*, et shadcn *Sonner* pour les toasts.
10. **`LeagueTable`** : classement d'environ 30 élèves, la ligne de l'utilisateur en violet avec un badge « ▲ N », réordonnancement animé avec le `layout` de Motion.
11. **`BuddyBeam`** : le binôme. Deux avatars reliés par un faisceau en dégradé, avec le compteur « Série à deux ». Inspiration : Magic UI *Animated Beam*.
12. **`FlashcardStack`** : pile de cartes qu'on retourne en 3D d'un tap et qu'on balaie à droite (« Je sais ») ou à gauche (« À revoir »). Garde **toujours deux boutons équivalents** pour l'accessibilité. Implémente-la avec le `drag` de Motion ; React Bits *Stack* est autorisé comme base.
13. **`FocusTimer`** : grand anneau en dégradé sur fond encre, minuteur, et libellé qui passe de « Focus » à « Pause » avec Motion Primitives *Text Morph*.
14. **`SubjectCard`** : une matière avec son `RevioRing` en petit, le nombre de fiches et les échéances (texte magenta pour un contrôle proche).
15. **`BadgeCard`** : trois raretés (commun : aucun effet ; rare : bordure violette lumineuse ; épique : fond encre, carte légèrement inclinée avec reflet). Inspiration : Magic UI *Shine Border*, React Bits *Tilted Card*.
16. **Navigation** :
    - `MobileDock` : barre flottante sur fond encre avec 4 onglets et, au centre, le bouton « Réviser » en dégradé et surélevé. L'onglet actif est une pastille qui glisse (Animate UI *Motion Highlight* / *Tabs*).
    - `DesktopSidebar` : menu vertical sur fond encre, bouton « Réviser maintenant » et carte profil avec la barre d'XP.
    - Sous 768 px, on affiche le dock ; au-dessus, la sidebar.

## 4. Écrans à intégrer

Reproduis fidèlement les maquettes, en utilisant des **données fictives** typées dans `lib/mock/`. Ne branche aucun backend dans cette étape.

| Maquette | Route proposée | Contenu |
|---|---|---|
| `Fusion-01-Accueil` / `Web-01-Accueil` | `/` | présence, révision du jour, XP, quêtes, activité en direct (et en desktop : fil, série, binôme, ligue) |
| `Fusion-02-Fil` | `/fil` | onglets Amis / Ma classe / Groupes, bandeau « rejoindre », fiches partagées, kudos |
| `Fusion-03-Focus` | `/focus` | plein écran sombre, sans dock, minuteur, binôme, amis en focus |
| `Fusion-04-Progression` | `/progression` | niveau, story « Ta semaine », série, badges, ligue |
| `Fusion-05-Fiches` | `/fiches` | recherche, filtres par matière, pile « à réviser aujourd'hui », matières, fiches partagées |

Pour le desktop, fais le layout responsive avec flex-wrap, comme dans `Web-01-Accueil` : sidebar, colonne principale, colonne de droite qui passe dessous sous environ 900 px.

## 5. Mouvement et accessibilité

- Micro-interactions en 150 ms, transitions en 300 ms, ressort (`stiffness: 300, damping: 24`).
- Les célébrations (confettis, ola, montée de niveau) se jouent **une fois par événement**, jamais en boucle.
- Respecte `prefers-reduced-motion` : remplace les animations par un simple fondu (`useReducedMotion` de Motion).
- Utilise de vrais `<button>`, `<a href>` et `<input>` avec leur `<label>`. Mets un `aria-label` sur les boutons qui n'ont qu'une icône, et `aria-current="page"` sur l'onglet actif.
- Contraste : 4,5:1 minimum pour le texte (les couleurs ci-dessus respectent déjà ce seuil). Cibles tactiles de 44 px minimum.
- Les règles anti-pression font partie du produit, à respecter dans l'interface :
  - un seul encouragement par jour et par ami ;
  - aucune notification entre 21 h et 8 h ;
  - pas de compteur de « likes » public.

## 6. Méthode de travail

- Travaille sur une branche dédiée (`feat/design-revio`), avec des commits petits et lisibles : tokens, puis composants, puis écrans, puis notices.
- Ne modifie pas la logique métier ni le backend existants. Si un composant existant entre en conflit avec le design, signale-le au lieu de le supprimer.
- À la fin :
  - lance le lint, le typecheck et le build, et corrige les erreurs ;
  - fais une page de démo `/design-system` qui affiche tous les composants de `components/revio/` dans leurs états principaux ;
  - fais-moi un résumé : ce qui est fait, les écarts avec les maquettes, les choix que tu as faits, et ce qui reste à brancher sur les vraies données.
