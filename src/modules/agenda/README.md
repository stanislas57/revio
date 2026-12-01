# Module `agenda` — Responsable : Stan

Événements privés (révision, cours, indisponibilité, autre) + examens du module `academic`, en vues jour / semaine / mois.
Table : `calendar_events` (propriétaire uniquement, migration `20261125050000_calendar_events.sql`).

Hypothèses (à valider) :

- Dates et heures « murales » dans le fuseau de l'utilisateur, sans `timestamptz` : un créneau à 18 h reste à 18 h après un changement d'heure.
- Un événement ne passe pas minuit ; pas de fuseau multiple.
- Répétition simple (aucune, quotidienne, hebdomadaire), toujours bornée (un an au plus). Modifier ou supprimer agit sur **toute la série** (pas d'exception par occurrence).
- Les examens se gèrent depuis l'Accueil ; l'agenda les affiche seulement.
- Un créneau de révision qui chevauche un autre créneau ou une indisponibilité est signalé, jamais bloqué.

Hors périmètre ici : génération automatique du planning (S-17, `planning`).

## Ajout rapide, sans saisie (`quick-add.tsx`, `domain/quick-add.ts`)

L'agenda s'ajoute par un parcours de gros boutons : type (Révision, Cours, Examen, Devoir, Projet, Pause), matière (ses
matières, ou « Autre » avec des libellés prêts), jour (Aujourd'hui, Demain, Après-demain, Ce week-end, Semaine prochaine),
heure et durée (une seule fois, sans passer minuit), récapitulatif, « Ajouter ». Aucune règle nouvelle côté serveur :
`addEvent` (ou `addExam` pour un examen, qui dure toute la journée) valide tout. Correspondance avec la base : Révision →
`study`, Cours → `class`, Pause → `unavailable`, Devoir et Projet → `other` (le type est dans le titre). L'ancien formulaire
reste, replié sous « Saisie détaillée », pour l'heure précise, la répétition et la date libre. **Saisie détaillée et modification (`event-form.tsx`, `event-pickers.tsx`, D-53)** : rien à taper pour l'heure ni la date (curseurs par quarts d'heure, petit calendrier, cartes de type, pastilles de matière et de répétition) ; le nom et le lieu restent facultatifs. Calculs purs : `domain/event-picker.ts`.

## Emploi du temps : les trois vues (`agenda-header.tsx`, `week-grid.tsx`, `agenda-day.tsx`, `month-grid.tsx`)

Apparence **exacte du design** « Emploi du temps organique » (D-33, D-36) : couleurs de l'archive sauf le noir, remplacé par
le Violet profond `#332A8F`, Space Grotesk pour les titres, Inter pour le texte ; coins irréguliers (`components/organic.ts`),
fond pointillé, cartes décalées.

- **Semaine** : trois cartes (prochain contrôle en dégradé, anneau de la semaine, créneaux libres avec « Tout planifier »),
  la légende (Cours, Révision, Contrôle, Indisponible, Créneau suggéré, Maintenant), puis la grille horaire (8 h à 19 h,
  élargie si besoin ; **1 px par minute**, soit 60 px par heure ; chevauchements côte à côte ; carte en cours cerclée de
  magenta ; trait « maintenant » avec son heure). Les créneaux libres sont des cartes en pointillé : un appui planifie une
  révision de 45 min. **Une seule grille, sur téléphone et sur ordinateur (`week-grid.tsx`, D-47 et D-48)** : au zoom minimal toute la semaine tient dans la largeur (jamais de défilement de la page) ; le zoom (deux doigts, ctrl + molette, boutons − / +, curseur, touches + et −) agrandit les colonnes, les heures et le texte, et la grille glisse sur le côté. Lundi à vendredi sont plus larges, samedi et dimanche une bande plus étroite à part ; le choix « Lun–Ven » / « Semaine entière » (par défaut) est retenu sur l'appareil. Cartes aux coins presque droits ; un nom n'est jamais coupé par une lettre (la carte grandit, la colonne s'élargit, des cours qui se chevauchent et ne tiennent pas forment un bloc « N cours » qui mène au jour). Sur ordinateur (grille d'au moins 640 px) le texte et les heures sont un peu plus grands (1 px par minute au départ). Calculs purs : `domain/week-phone.ts`. Sur téléphone la grille passe en tête de page, avant les trois cartes de résumé.
- **Jour** : bande des sept jours (« DS » un jour de contrôle), frise verticale (fait / en cours avec barre de progression et
  « fin dans … » / à venir), « Pause déjeuner » entre deux cours, lieu affiché. Les actions d'avant restent.
- **Mois** : pastille sombre avec point magenta pour aujourd'hui, dégradé pour un contrôle, bande lilas derrière les jours
  d'étude consécutifs (**série**, au moins 10 min de séances réelles sur 30 jours), « 17 jours de série · record 23 » (vrai
  `user_stats`), légende, « À venir ».
- **Lieu** : colonne `calendar_events.location` (migration `20261129100000_event_location.sql`, 1 à 60 caractères,
  facultatif, mêmes règles RLS que l'événement), champ « Lieu » du formulaire, affiché sur la carte et dans « En ce moment »
  (menu latéral, `getNowItem`).
- Logique pure et testée : `domain/timetable.ts` (placement, durées, « maintenant », `findFreeSlots`, `lunchBreak`,
  `revisedInWeek`, `percentOf`). La page est un instantané : « aujourd'hui » et « maintenant » sont lus à chaque chargement.

**Réel ou non** : le cercle de la semaine compare les minutes **réellement révisées** (séances) à l'objectif quotidien × 7 ;
si les statistiques (30 jours) ne couvrent pas la semaine, il affiche la révision **prévue** et le dit. Les créneaux libres
sont calculés à partir de l'agenda (45 min, 8 h–21 h, jamais avant maintenant, 3 h de révision par jour au plus) : convention
Revio, pas une règle d'établissement.

**Affichés « Bientôt » ou avec des exemples, sans fond** (`components/soon.tsx`, boutons éteints) : synchronisation ENT, carte
« binôme » (Sarah), « +30 XP » sur les créneaux, jokers de série, révision
avec un binôme et suggestion de Revio dans la journée. Le fond est décrit dans `docs/SOON-BACKEND.md`. La flèche de retour des
vues Jour et Mois est réelle (retour à la semaine).

## Téléphone et titres des cartes (D-43)

Sur téléphone : choix Jour / Semaine / Mois, puis « Planifier une révision » et « Aujourd'hui », puis les flèches. Une carte de révision écrit « Maths »
et non « Révision Maths » (`domain/display.ts`, affichage seulement : le titre enregistré ne change pas, le mot reste dans le nom accessible de la carte).

**« Valider mes cours » (D-61)** : table privée `event_checks`, règles dans `domain/checks.ts` et dans le déclencheur de la migration `20261130110000_event_checks.sql`.
