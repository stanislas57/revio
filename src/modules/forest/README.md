# Module `forest`

« Ma forêt » (D-70) : chaque séance terminée plante un arbre. Fiche : `docs/FOREST.md`.

- Aucune table : la forêt se calcule à partir des séances terminées (`study_sessions`, propriétaire seulement).
- `domain/` : tailles, essences rares (série), regroupement par mois. Convention Revio.
- `server/` : `getMyForest()` (`requireUser()`, lecture par pages).
- `components/` : dessins SVG faits dans le code, arbre en cours, vue de la forêt.
