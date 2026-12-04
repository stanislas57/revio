# Module `agenda` — données seulement (le calendrier est retiré, D-84)

L'écran Agenda (`/agenda`, vues jour / semaine / mois, ajout rapide, validation des cours) a été supprimé. Le module ne garde
que ce que d'autres écrans lisent encore :

- `domain/` : dates « murales » (`dates.ts`), occurrences des événements répétés (`occurrences.ts`), créneaux libres et heure
  locale (`timetable.ts`, utilisé par « Répartir mon temps »), curseur d'heures (`event-picker.ts`, utilisé par l'ajout d'un
  examen), types partagés (`types.ts`).
- `server/queries.ts` : `getAgendaData` (« Répartir mon temps » évite les cours déjà enregistrés), `getNowItem` (l'événement en
  cours dans la coque), `validate.ts` (erreurs de validation des actions de Notes).

Tables conservées, sans écran pour les modifier : `calendar_events`, `event_checks` (propriétaire uniquement). Elles restent dans
l'export « Mes données » et sont supprimées avec le compte. Aucune table n'a été supprimée.
