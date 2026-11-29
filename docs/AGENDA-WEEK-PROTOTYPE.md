# Prototype : la semaine de l'Agenda sur téléphone

Page : `/design-system/agenda-semaine` (publique, non indexée, `MockBadge`). Événements inventés : **rien dans la base, rien dans l'Agenda réel**.
Code : `src/app/design-system/agenda-semaine/` (`sample-data.ts`, `geometry.ts`, `week-prototype.tsx`). Captures : `docs/captures/agenda-week-prototype/`
(`<variante>-<état>-<largeur>-<thème>.png`, 375 et 390 px, clair et sombre).

## Ce que les trois variantes ont en commun

- **Cartes aux coins presque droits** (3 px) : le début et la fin se lisent sur la hauteur ; lignes d'heure pleines, demi-heures en pointillé quand on zoome.
  Le reste du design reste (couleurs D-33, Violet profond, Space Grotesk).
- **Les noms ne sont jamais cachés** : le texte passe à la ligne par mots, la carte grandit plutôt que de couper. Un cours de 25 minutes s'écrit sur une ligne
  (« 11:00 Point devoirs »). Quand l'espace manque, **trois cours qui se chevauchent** deviennent un bloc « 3 cours · 09:00–11:30 » (les titres restent pour les lecteurs
  d'écran) ; en zoomant, ils se séparent. Une colonne s'élargit pour le jour qui a des chevauchements, jusqu'à ce que chaque mot tienne entier.
- **Week-end à part** (A et C) : bande plus étroite, teintée, séparée des cinq jours par un espace.

| Variante                | Choix 5 / 7 jours | Zoom + glisser | Week-end |
| ----------------------- | ----------------- | -------------- | -------- |
| A · Zoom et glisser     | non               | oui            | à part   |
| B · Bascule 5 / 7 jours | oui               | non            | égal     |
| C · Les deux            | oui               | oui            | à part   |

- **Geste** : pincer à deux doigts (événements `touch`), `ctrl` + molette (pincement du pavé tactile), glisser = défilement natif. **Équivalents** : boutons − / +,
  curseur « Niveau de zoom » (clavier), touches + et − sur la grille. Le zoom change la largeur des colonnes (de « tout dans l'écran » à ~200 px), la hauteur
  de l'heure (52 → 84 px) et le texte (10,5 → 14 px).
- **Choix 5 / 7 jours** : deux segments « Lun–Ven » / « Semaine entière » (cibles de 44 px), valeur par défaut **Semaine entière**, retenu sur l'appareil
  (`localStorage`, avec repli si le stockage est refusé). En « Lun–Ven », la page dit combien d'événements du week-end sont masqués.

## Mesures (Chromium émulé, 375 px, données du prototype)

| État                            | Cartes                   | Mots coupés entre deux lignes                           | Défilement latéral     |
| ------------------------------- | ------------------------ | ------------------------------------------------------- | ---------------------- |
| A / C, 7 jours, zoom 0 %        | 17 + 2 blocs « N cours » | 8 (Philosophie, Enseignement, scientifique, Éducation…) | non (tout tient)       |
| C, 5 jours, zoom 0 %            | 15 + 2 blocs             | 2 (Enseignement, scientifique)                          | non                    |
| B, 7 jours / 5 jours            | 17 / 15 + 2 blocs        | 8 / 5                                                   | non                    |
| A / C, 7 jours, **zoom ≥ 40 %** | 20                       | **0**                                                   | oui (1 040 px et plus) |
| C, 5 jours, zoom ≥ 40 %         | 18                       | **0**                                                   | oui                    |

Lecture : **seul le zoom permet des noms entiers** ; sans zoom (B) ou au zoom minimal, les noms longs sont coupés par mots (césure automatique en dernier recours),
jamais par une lettre isolée comme « SV / T ». Le zoom maximal fait ~1 500 px (7 jours) ou 1 200 px (5 jours) : environ quatre écrans de large.
Axe (WCAG 2.2 AA, clair et sombre, 375 / 390 / 1440 px) : aucune violation, aucun débordement de la page.

## Recommandation

**C**, avec « Semaine entière » par défaut et le zoom au minimum (la vue d'ensemble demandée). Le choix « Lun–Ven » est le raccourci des jours d'école ;
le zoom est la lecture précise. B seule ne tient pas la promesse « noms entiers » ; A seule oblige à zoomer pour supprimer le week-end.

Ce que ça coûtera (pas encore fait, rien à décider avant ton choix) :

- **Gestes tactiles** : pincement écrit avec des événements `touch` ; vérifié seulement dans Chromium émulé (deux doigts simulés). **Non testé** sur un vrai iPhone
  (Safari) ni un vrai Android. `touch-action: pan-x pan-y` coupe le zoom natif de la page sur la grille : à valider sur appareil.
- **Accessibilité du zoom** : boutons, curseur et touches existent ; à garder tels quels. La région défilable est focusable.
- **Performance** : la géométrie est recalculée à chaque pas de zoom ; correct avec ~20 cartes, **non mesuré** avec une vraie semaine chargée.
- **À reporter dans la vraie grille** (absent du prototype) : cartes en liens vers le jour, trait « maintenant », créneaux libres, rangée « journée » des contrôles,
  conflits, `lang="fr"` pour la césure. Le bloc « N cours » devra mener au jour (lien, pas un faux bouton).
- **Ce qu'on ne sait pas encore** : si 40 % de zoom suffit sur de vrais emplois du temps (noms plus longs, plus de chevauchements) ; si l'estimation de largeur des
  mots (0,6 em) tient pour toutes les polices et tailles de texte du système.

## Module Agenda (Stan)

Ce prototype ne modifie pas `src/modules/agenda/` (il ne fait qu'**importer** `cardClass` / `subTextClass` de `kind-style.ts` pour avoir les mêmes couleurs).
L'implémentation, elle, touchera `week-grid.tsx` et `agenda/page.tsx` : à signaler à Stan dans sa PR. Elle remplacerait en partie D-45 (vue d'ensemble en 7 colonnes égales).
