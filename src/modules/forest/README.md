# Module `forest` — Responsable : Charles

« Ma forêt » (D-70) : chaque séance terminée plante un arbre. Fiche : `docs/FOREST.md`.

- Les arbres se calculent à partir des séances terminées (`study_sessions`, propriétaire seulement).
- Seule table écrite : `forest_spots` (D-116), la place choisie quand l'élève glisse un arbre sur « Ma forêt ».
  Propriétaire seulement ; pas de ligne = place automatique (`spotFor`). Actions : `server/actions.ts`.
- `domain/` : tailles, essences rares (série), dessins et texte alternatif, regroupement par mois. Convention Revio.
- Un arbre ordinaire prend l'un de cinq dessins (chêne, peuplier, sapin enneigé, bouleau, pin parasol), tiré de
  l'identifiant de la séance. Purement décoratif ; bouleau, sapin et pin parasol viennent des dessins de la PR #150.
- `server/` : `getMyForest()` (`requireUser()`, lecture par pages).
- `components/` : dessins SVG faits dans le code, arbre en cours, vue de la forêt.
- Les arbres achetés avec l'ancienne boutique (D-69) restent dans la table `forest_trees` (lecture par leur propriétaire,
  export, suppression avec le compte) ; l'application ne les affiche pas.
