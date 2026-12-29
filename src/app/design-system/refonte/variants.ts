/** Prototype only: the three directions shown on /design-system/refonte, and what each one changes. */

export type Variant = "A" | "B" | "C";
export const VARIANTS: Variant[] = ["A", "B", "C"];

export type VariantInfo = {
  name: string;
  pitch: string;
  changes: string[];
  hidden: string[];
  estimate: string;
};

export const VARIANT_INFO: Record<Variant, VariantInfo> = {
  A: {
    name: "Boussole",
    pitch:
      "Calme et guidée : l'objectif d'abord. Une jauge, une note à viser par matière, un geste par écran.",
    changes: [
      "Première visite : une carte « Revio en 4 verbes » puis un seul bouton « Ajouter ma première note ».",
      "Notes : la moyenne dans un anneau avec le repère de l'objectif ; chaque matière dit « Vise 17,5 au prochain contrôle ».",
      "« Et si j'avais 14 ? » directement sur Notes (plus de page Scénarios à trouver).",
      "Réviser : l'anneau devient le chrono, l'arbre pousse au centre ; la forêt de la semaine juste à côté.",
      "Social : le Binôme en grande carte tout en haut (série, rejoindre, encourager, rendez-vous).",
      "Navigation : Notes · Réviser · Amis · Plus (Accueil fusionné dans Notes).",
    ],
    hidden: [
      "Conseils Revio pour 3 jours, XP/niveau sur l'Accueil, ligue, duels, fiches, classement → « Plus ».",
      "Comparer deux scénarios, scénarios enregistrés → « Plus d'options » dans « Et si… ».",
      "Répartir mon temps → depuis Réviser (« Combien de temps pour chaque matière cette semaine ? »).",
    ],
    estimate:
      "≈ 7 à 9 jours : tokens et fond (1 j), première visite (1 j), Notes (2-3 j, réutilise simulateur et required-grade), suppressions + relevé (1-2 j, dont une migration), Réviser/forêt (1 j, sur le Focus existant), Social/Binôme (1-2 j), e2e et axe (1 j).",
  },
  B: {
    name: "Terrain de jeu",
    pitch:
      "Très ludique : matières en tuiles colorées, gros chiffres qui rebondissent, célébrations, binôme en « duo ».",
    changes: [
      "Première visite : 3 étapes d'un geste (objectif → matières → forêt), avec un aperçu qui se remplit en direct.",
      "Notes : grand bandeau dégradé avec la moyenne et l'objectif 🎯 ; tuiles par matière avec mini-courbe et badge « vise 13 ».",
      "Célébration (confettis légers) quand l'hypothèse atteint l'objectif ; progression depuis la rentrée en courbe.",
      "Réviser : grande carte violette, matière conseillée, durées avec l'arbre à gagner (🌿 25 min, 🌳 45 min), l'arbre grandit pendant la séance, récolte avec confettis.",
      "Forêt : jardin en grille où le nouvel arbre tombe en place, objectif d'heures de la semaine, arbres rares débloqués par la série.",
      "Social : duo Binôme avec flamme animée, défi du jour à deux, encouragement en un geste.",
      "Navigation : Notes · Réviser · Forêt · Amis (Plus dans l'avatar).",
    ],
    hidden: [
      "Accueil actuel (Ta prochaine action, carrés XP/Série/Séances/Amis) remplacé par les étapes puis Notes.",
      "Ligue, duels, fiches, groupes → onglet secondaire « Plus » de Social.",
      "Examens à venir → badge sur la tuile de la matière, plus de carte dédiée.",
    ],
    estimate:
      "≈ 10 à 12 jours (Réviser et forêt inclus, ≈ 2 j : carte de lancement, arbre qui grandit, récolte, jardin) : la plus riche en animations (tuiles, célébrations, flamme) et à tester en mouvement réduit ; mêmes besoins serveur que A, plus « défi du jour à deux » (nouvelle règle, à cadrer).",
  },
  C: {
    name: "Fil du jour",
    pitch:
      "Simple et éditoriale : une colonne, des phrases. La courbe et le fil des notes racontent ta progression.",
    changes: [
      "Première visite : une phrase, quatre lignes « verbe + exemple », un bouton.",
      "Notes : courbe mois par mois en tête (suivi dans le temps), puis le fil de tes dernières notes, supprimables en un geste.",
      "« Et si j'avais [14] en [Maths] ? » écrit comme une phrase, avec − / +.",
      "Réviser : « Réviser [SVT] pendant [25 min] » puis une seule ligne de progression ; la forêt en bandeau qui défile.",
      "Social : bandeau Binôme épinglé (compact) au-dessus du fil d'activité des amis.",
      "Navigation : Notes · Réviser · Amis, et « Plus » en bas de chaque page.",
    ],
    hidden: [
      "Toutes les cartes de stats de l'Accueil, la ligue et les tuiles Social secondaires.",
      "Simulateur multi-notes et comparaison → lien « Simulation avancée ».",
      "Import de relevé → bouton dans « Ajouter », plus en tête de Notes.",
    ],
    estimate:
      "≈ 6 à 8 jours (Réviser et forêt inclus, ≈ 1 j) : la moins coûteuse (peu de nouveaux composants, surtout de la mise en page) ; la courbe mensuelle demande une requête d'historique (calcul serveur des moyennes par mois).",
  },
};

/** Labels that are unclear today, and what every variant proposes instead. */
export const RENAMES: { before: string; after: string }[] = [
  { before: "Mes scénarios", after: "Et si j'avais 14 au prochain contrôle ?" },
  { before: "Répartir mon temps", after: "Combien de temps pour chaque matière cette semaine ?" },
  { before: "Quelle note viser ?", after: "Quelle note viser pour atteindre mon objectif ?" },
  { before: "Matières et notes", after: "Mes matières (et leurs notes)" },
  { before: "Importer un relevé", after: "Importer mon bulletin (PDF ou photo)" },
  { before: "Lance un focus", after: "Réviser 25 min et planter un arbre" },
  { before: "Conseils Revio pour 3 jours", after: "Quoi réviser ces 3 jours ? (dans Plus)" },
  { before: "Ligue Bronze", after: "Classement entre amis (dans Plus)" },
  { before: "Plus : groupes, binôme, fiches", after: "Binôme en haut ; groupes et fiches dans Plus" },
];
