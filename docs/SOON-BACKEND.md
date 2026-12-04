# Notes : les éléments « bientôt » et leur fond à coder

Ces éléments du design sont **affichés avec la mention « Bientôt » ou « Données d'exemple »**, boutons éteints, sans rien lire
ni écrire (`src/modules/academic/components/soon.tsx`, et `SoonBadge` dans
`src/components/states/not-implemented.tsx`). Quand le fond existe, on garde le balisage et on remplace l'exemple par les vraies
données. Les éléments de Social sont dans `docs/SOCIAL-BACKEND.md`. Tout ce qui suit est une **proposition** : Stan décide du
schéma. Règles de `CLAUDE.md` : nouvelle table = RLS + policies `to authenticated` + cas dans `scripts/test-rls.mjs` ; l'XP
n'est jamais écrite par le client (fonction `security definer`, `idempotency_key` déterministe) ; entrées validées avec Zod ;
`requireUser()` partout ; notes et matières jamais visibles d'un autre utilisateur ; utilisateurs potentiellement mineurs.

## Agenda

L'écran Agenda et ses éléments « bientôt » (ENT, XP des créneaux, joker, binôme, flashcards suggérées) ont été retirés avec le calendrier (D-84).

## Notes

| Élément (où)                                                                | Fond à coder                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **3 rythmes de révision** et **Appliquer le scénario réaliste** (Scénarios) | Un modèle de prévision : Revio ne sait pas combien de points une heure de travail fait gagner (`time-allocation.ts`). À décider : ne rien promettre (garder des exemples) ou une convention affichée comme telle. « Appliquer » = créer les révisions dans l'agenda (existe : `placeStudyBlocks`). |

La bascule Trimestre / Année, « Envoyer depuis mon téléphone » et « À réviser en priorité » (avec « Réviser N min ce soir » et « Dérivées : 3 erreurs au dernier quiz ») sont retirés de Notes (D-74).

## Ordre conseillé

Les heures d'examen (D-59), « Prêt à X % » (D-60) et les coches de validation (D-61) sont faits. Ensuite : 2. Trimestre / Année → 5. Jokers → 6. Envoyer depuis mon téléphone → 7. le reste avec Social. Une PR par élément, avec sa
migration, ses cas `scripts/test-rls.mjs` et un test e2e connecté.
