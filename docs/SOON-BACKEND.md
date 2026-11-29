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
| **Heures d'examen** (« À venir », mention sous la liste ; « sam. 8:00 – 10:00 » dans le design)                 | Migration : `exams.start_time` et `exams.end_time` (facultatifs, même contrainte que `calendar_events`), champs dans `examSchema`, le formulaire d'examen (Notes) et `getUpcomingExams` ; afficher « 8:00 – 10:00 » dans les cartes d'examen de l'agenda et de Notes.                            |
| **Synchroniser mon ENT** (rangée sous la semaine ; « Cours synchronisés avec ton ENT · mis à jour il y a 2 h ») | Intégration externe avec les établissements : **hors périmètre décidé** par les fondateurs tant que ce n'est pas rediscuté. Si oui : un import de calendrier (fichier `.ics` ou lien d'agenda de l'ENT), une table `calendar_sources` (url chiffrée, dernière synchro) et un job de mise à jour. |
| **Valider mes cours** (rangée ; coches sur les cartes)                                                          | Table `event_checks` (event_id, occurrence_on, user_id, checked_at, unique par occurrence). Une coche n'est jamais déduite : c'est la personne qui valide, ou une séance Focus liée à la révision. Sur les cartes passées : coche lime.                                                          |
| **+30 XP chacun** (créneaux suggérés, journée)                                                                  | Définir la règle (convention Revio) : XP d'une révision planifiée puis réalisée. Fonction `security definer`, `idempotency_key = slot:<date>:<start>`, plafond par jour. Ne jamais l'écrire côté client ; l'afficher seulement quand la règle existe.                                            |
| **Joker utilisé** (légende du mois)                                                                             | Table `streak_jokers` (user_id, used_on, unique) ; règle à décider avec Charles (nombre de jokers par mois, un joker protège un jour sans séance). Calcul de la série (`user_stats`) à adapter côté serveur ; les jours joker apparaissent en pointillé dans le mois.                            |
| **Binôme** (4ᵉ carte du résumé, « Révision avec Sarah »)                                                        | Voir `docs/SOCIAL-BACKEND.md` §6 (table `buddies`, série à deux). Dans l'agenda : une séance planifiée à deux = un événement partagé (copie liée dans l'agenda de l'autre, avec son accord).                                                                                                     |
| **Suggéré par Revio · Flashcards** (journée)                                                                    | Dépend des fiches de révision (Social §1). Sinon : suggestion « révision libre » sans XP (déjà possible avec les créneaux libres).                                                                                                                                                               |

La flèche de retour de la vue Jour et de la vue Mois est **réelle** (retour à la semaine), elle ne demande rien.

## Notes

| Élément (où)                                                                | Fond à coder                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Prêt à X %** (carte du prochain examen, frise des examens)                | **Définir ce que « prêt » veut dire** avant de coder (sans quoi le pourcentage est inventé). Piste simple : minutes réellement révisées dans la matière depuis la création de l'examen ÷ minutes recommandées par la répartition du temps (`allocateStudyTime`), plafonné à 100 %. Calcul serveur, jamais côté client. |
| **Trimestre / Année** (en-tête de Mes notes)                                | Les trimestres varient selon l'établissement : stocker les dates de début de trimestre (`academic_settings.terms`, 3 dates) ou une convention Revio affichée. Filtrer les notes par `graded_on` ; moyenne, courbe et priorités à recalculer sur la période.                                                            |
| **Envoyer depuis mon téléphone** (Importer)                                 | Un lien ou un QR à usage unique qui ouvre sur le téléphone une page d'envoi (jeton court, expirant en 10 min, lié au compte) ; le texte lu arrive sur l'ordinateur. Table `upload_tokens` (token haché, user_id, expires_at). Rien n'est conservé après l'analyse (comme aujourd'hui).                                 |
| **3 rythmes de révision** et **Appliquer le scénario réaliste** (Scénarios) | Un modèle de prévision : Revio ne sait pas combien de points une heure de travail fait gagner (`time-allocation.ts`). À décider : ne rien promettre (garder des exemples) ou une convention affichée comme telle. « Appliquer » = créer les révisions dans l'agenda (existe : `placeStudyBlocks`).                     |
| **Dérivées : 3 erreurs au dernier quiz** (première priorité)                | Suppose des quiz (flashcards, Social §1/§4) qui enregistrent des erreurs par notion. Table `quiz_results` (user_id, subject_id, topic, correct, at) ; visible de la personne seule.                                                                                                                                    |

Le bouton « Réviser N min ce soir » de la première priorité est **réel** (il ouvre Focus) ; la durée vient du partage de l'objectif
quotidien.

## Ordre conseillé

1. Heures d'examen (petit, migration simple, utile tout de suite) → 2. Prêt à X % (une fois défini) → 3. Coches de validation →
2. Trimestre / Année → 5. Jokers → 6. Envoyer depuis mon téléphone → 7. le reste avec Social. Une PR par élément, avec sa
   migration, ses cas `scripts/test-rls.mjs` et un test e2e connecté.
