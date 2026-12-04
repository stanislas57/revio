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
| **Trimestre / Année** (en-tête de Mes notes)                                | Les trimestres varient selon l'établissement : stocker les dates de début de trimestre (`academic_settings.terms`, 3 dates) ou une convention Revio affichée. Filtrer les notes par `graded_on` ; moyenne, courbe et priorités à recalculer sur la période.                                        |
| **Envoyer depuis mon téléphone** (Importer)                                 | Un lien ou un QR à usage unique qui ouvre sur le téléphone une page d'envoi (jeton court, expirant en 10 min, lié au compte) ; le texte lu arrive sur l'ordinateur. Table `upload_tokens` (token haché, user_id, expires_at). Rien n'est conservé après l'analyse (comme aujourd'hui).             |
| **3 rythmes de révision** et **Appliquer le scénario réaliste** (Scénarios) | Un modèle de prévision : Revio ne sait pas combien de points une heure de travail fait gagner (`time-allocation.ts`). À décider : ne rien promettre (garder des exemples) ou une convention affichée comme telle. « Appliquer » = créer les révisions dans l'agenda (existe : `placeStudyBlocks`). |
| **Dérivées : 3 erreurs au dernier quiz** (première priorité)                | Suppose des quiz (flashcards, Social §1/§4) qui enregistrent des erreurs par notion. Table `quiz_results` (user_id, subject_id, topic, correct, at) ; visible de la personne seule.                                                                                                                |

Le bouton « Réviser N min ce soir » de la première priorité est **réel** (il ouvre Focus) ; la durée vient du partage de l'objectif
quotidien.

## Ordre conseillé

Les heures d'examen (D-59), « Prêt à X % » (D-60) et les coches de validation (D-61) sont faits. Ensuite : 2. Trimestre / Année → 5. Jokers → 6. Envoyer depuis mon téléphone → 7. le reste avec Social. Une PR par élément, avec sa
migration, ses cas `scripts/test-rls.mjs` et un test e2e connecté.
