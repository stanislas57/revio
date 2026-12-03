# Module `forest` — Responsable : Charles

« Ma forêt » (D-70) : chaque séance terminée plante un arbre. Fiche : `docs/FOREST.md`.

- Aucune table : la forêt se calcule à partir des séances terminées (`study_sessions`, propriétaire seulement).
- `domain/` : tailles, essences rares (série), regroupement par mois. Convention Revio.
- `server/` : `getMyForest()` (`requireUser()`, lecture par pages).
- `components/` : dessins SVG faits dans le code, arbre en cours, vue de la forêt.
- Les arbres achetés avec l'ancienne boutique (D-69) restent dans la table `forest_trees` (lecture par leur propriétaire,
  export, suppression avec le compte) ; l'application ne les affiche pas.
