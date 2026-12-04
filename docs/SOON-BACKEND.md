# Agenda et Notes : les éléments « bientôt » et leur fond à coder

Ces éléments du design sont **affichés avec la mention « Bientôt » ou « Données d'exemple »**, boutons éteints, sans rien lire
ni écrire (`src/modules/agenda/components/soon.tsx`, `src/modules/academic/components/soon.tsx`, et `SoonBadge` dans
`src/components/states/not-implemented.tsx`). Quand le fond existe, on garde le balisage et on remplace l'exemple par les vraies
données. Les éléments de Social sont dans `docs/SOCIAL-BACKEND.md`. Tout ce qui suit est une **proposition** : Stan décide du
schéma. Règles de `CLAUDE.md` : nouvelle table = RLS + policies `to authenticated` + cas dans `scripts/test-rls.mjs` ; l'XP
n'est jamais écrite par le client (fonction `security definer`, `idempotency_key` déterministe) ; entrées validées avec Zod ;
`requireUser()` partout ; notes et matières jamais visibles d'un autre utilisateur ; utilisateurs potentiellement mineurs.

## Agenda

| Élément (où)                                                                                                    | Fond à coder                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Synchroniser mon ENT** (rangée sous la semaine ; « Cours synchronisés avec ton ENT · mis à jour il y a 2 h ») | Intégration externe avec les établissements : **hors périmètre décidé** par les fondateurs tant que ce n'est pas rediscuté. Si oui : un import de calendrier (fichier `.ics` ou lien d'agenda de l'ENT), une table `calendar_sources` (url chiffrée, dernière synchro) et un job de mise à jour. |
| **+30 XP chacun** (créneaux suggérés, journée)                                                                  | Définir la règle (convention Revio) : XP d'une révision planifiée puis réalisée. Fonction `security definer`, `idempotency_key = slot:<date>:<start>`, plafond par jour. Ne jamais l'écrire côté client ; l'afficher seulement quand la règle existe.                                            |
| **Joker utilisé** (légende du mois)                                                                             | Table `streak_jokers` (user_id, used_on, unique) ; règle à décider avec Charles (nombre de jokers par mois, un joker protège un jour sans séance). Calcul de la série (`user_stats`) à adapter côté serveur ; les jours joker apparaissent en pointillé dans le mois.                            |
| **Binôme** (4ᵉ carte du résumé, « Révision avec Sarah »)                                                        | Voir `docs/SOCIAL-BACKEND.md` §6 (table `buddies`, série à deux). Dans l'agenda : une séance planifiée à deux = un événement partagé (copie liée dans l'agenda de l'autre, avec son accord).                                                                                                     |
| **Suggéré par Revio · Flashcards** (journée)                                                                    | Dépend des fiches de révision (Social §1). Sinon : suggestion « révision libre » sans XP (déjà possible avec les créneaux libres).                                                                                                                                                               |

La flèche de retour de la vue Jour et de la vue Mois est **réelle** (retour à la semaine), elle ne demande rien.

## Notes

| Élément (où)                                                                | Fond à coder                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **3 rythmes de révision** et **Appliquer le scénario réaliste** (Scénarios) | Un modèle de prévision : Revio ne sait pas combien de points une heure de travail fait gagner (`time-allocation.ts`). À décider : ne rien promettre (garder des exemples) ou une convention affichée comme telle. « Appliquer » = créer les révisions dans l'agenda (existe : `placeStudyBlocks`). |

La bascule Trimestre / Année, « Envoyer depuis mon téléphone » et « À réviser en priorité » (avec « Réviser N min ce soir » et « Dérivées : 3 erreurs au dernier quiz ») sont retirés de Notes (D-74).

## Ordre conseillé

Les heures d'examen (D-59), « Prêt à X % » (D-60) et les coches de validation (D-61) sont faits. Ensuite : 2. Trimestre / Année → 5. Jokers → 6. Envoyer depuis mon téléphone → 7. le reste avec Social. Une PR par élément, avec sa
migration, ses cas `scripts/test-rls.mjs` et un test e2e connecté.
