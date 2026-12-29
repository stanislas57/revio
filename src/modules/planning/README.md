# Module `planning` — Conseils Revio sur 3 jours (D-84)

Plus de calendrier : le planning se résume à des **conseils pour aujourd'hui, demain et après-demain** (une ou deux matières
par jour, une durée suggérée, la raison), affichés sur l'Accueil et sur Réviser. Suggestions calculées selon une convention
Revio, jamais une méthode officielle.

- `domain/advice.ts` : `adviseNextDays` (pur, testé dans `advice.test.ts`). Règles en tête du fichier : budget = objectif
  quotidien des Réglages (15 min au moins, pas de 5), deux matières par jour (une sous 30 min), poids = score de priorité
  de Notes, multiplié jusqu'à ×4 par un examen à 7 jours ou moins, ×0,4 pour une matière déjà conseillée la veille (sauf
  examen à 2 jours ou moins), plus rien après l'examen.
- `domain/advice-inputs.ts` : `adviceSubjects` (tableau de bord de Notes → matières à peser), testé.
- `server/queries.ts` : `getMyAdvice()` pour Réviser (lectures propriétaire, `requireUser` via les requêtes appelées).
- La carte « Conseils Revio pour 3 jours » a été retirée de Réviser (D-119) : `adviseNextDays` reste calculé par
  `getMyAdvice()` mais n'est plus affiché ; Réviser montre les priorités et la soirée organisée (D-118).

Aucune table, aucune écriture : rien n'est enregistré. L'ancien générateur de séances (S-17, `generate.ts`) et ses actions
sont retirés ; la colonne `plan_status` de `calendar_events` reste en base, inutilisée.

## Soirée organisée et priorités (D-118)

- `domain/tonight.ts` : `rankPriorities` (urgent / bientôt / ok, jauge) et `planEvening` (30, 55 ou 75 min).
- `domain/evening-progress.ts` : l'étape suivante d'une soirée (pause, bloc, fin). La soirée est gardée dans
  `sessionStorage` (`components/evening-store.ts`), jamais en base.
- `components/evening-plan.tsx` (Réviser), `components/evening-next.tsx` (bilan d'une séance),
  `components/priorities-card.tsx`.
