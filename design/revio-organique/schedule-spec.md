# Revio — Emploi du temps : spécifications du design

27 nov. 2026 · exporté du document Claude Docs https://claude.ai/artifact/U6ThmYXV9PzmnCUw733imy

## Vue d'ensemble

L'emploi du temps Revio affiche sur un même calendrier les cours, les révisions planifiées et les contrôles à venir. Le design compte 3 écrans, dans le style « organique » de Revio.

| Écran | Format | Rôle |
| --- | --- | --- |
| Web · Semaine | Page responsive, 1440 px de large | Planifier la semaine, du lundi au samedi |
| Mobile · Ma journée | 390 × 844 px | Suivre la journée en cours, heure par heure |
| Mobile · Vue du mois | 390 × 844 px | Voir la série de révision et les contrôles du mois |

Les données affichées sont fictives : un emploi du temps type de Terminale, semaine du 23 au 29 novembre 2026, avec aujourd'hui = vendredi 27 à 16:26.

## Direction visuelle organique

Le style organique passe par les formes et le mouvement des lignes. La palette et la typographie restent celles de Revio.

**Formes**

- Événements en galets : coins arrondis irréguliers, différents d'un bloc à l'autre.
- Numéros de jour dans des formes souples (pas de cercles parfaits).
- Grandes formes douces en décor de fond, en lilas `#F6F1FF` et rose pâle `#FDEAF5`.
- Titres soulignés par un trait ondulé magenta.
- Ligne « maintenant » et fil de la journée ondulés.
- Lignes d'heure en pointillés dans la grille de la semaine.

**Palette**

| Couleur | Code | Usage |
| --- | --- | --- |
| Violet Revio | `#7B2FF7` | Actions, liens, révisions faites |
| Magenta | `#E11D8F` | Maintenant, cours en cours, série (en fond) |
| Magenta texte | `#C0157A` | Texte magenta sur blanc, fin du dégradé sous du texte |
| Encre | `#1A1030` | Texte, révisions Revio, menu |
| Lavande | `#E4D4FF` | Cours (Maths, Physique-Chimie) |
| Rose | `#FDE4F2` | Cours (Philosophie, Anglais, EPS) |
| Blanc bordé `#D9C8FA` | `#FFFFFF` | Cours (SVT, Histoire-Géo) |
| Lime XP | `#C6F432` | Gains d'XP uniquement, toujours sous texte encre |
| Texte doux | `#574E6B` / `#6B6280` | Horaires et salles (sur pastel / sur blanc) |

**Typographie**

- Space Grotesk 600–700 : titres, numéros de jour, noms de cours, chiffres.
- Inter 400–600 : texte, horaires, salles, boutons.
- Chiffres tabulaires pour les horaires et les durées.

## Types d'événements

Cinq types d'événements se distinguent par leur clarté et leur remplissage, pas seulement par la teinte.

| Type | Apparence | Contenu affiché |
| --- | --- | --- |
| Cours | Galet pastel (lavande, rose ou blanc bordé), texte encre | Horaire, matière, salle |
| Révision Revio | Galet encre, texte blanc | Horaire, sujet, partenaire ou avatars ; coche lime quand elle est faite |
| Contrôle | Galet en dégradé `#7B2FF7` → `#C0157A`, texte blanc | Horaire, intitulé (DS, contrôle, oral), salle, pastille « Demain » |
| Créneau suggéré | Galet blanc à bordure violette en pointillés | Horaire, activité proposée, badge « +30 XP », bouton « Ajouter » |
| Cours en cours | Galet blanc entouré de magenta | Mention « En cours », progression et temps restant |

La position actuelle est marquée par une ligne ondulée magenta, un point et une étiquette de l'heure (16:26).

## Écran web · Semaine

La page web montre la semaine du lundi au samedi, sous un résumé de 4 cartes. Elle s'organise de haut en bas :

1. **Menu (à gauche)**, fond encre : Accueil, Fil social, Mes fiches, Emploi du temps (actif), Progression, le bouton « Réviser maintenant » et une carte « En ce moment » (cours actuel et sa progression).
2. **En-tête** : « Semaine du 23 au 29 novembre », titre « Emploi du temps » souligné, sélecteur Jour / Semaine / Mois, flèches semaine précédente et suivante, bouton « Aujourd'hui » et bouton « Planifier une révision ».
3. **Résumé en 4 cartes** :
    - Prochain contrôle : « Demain », DS de Maths samedi 8:00–10:00, conseil « Révise 45 min ce soir ».
    - Révisé cette semaine : 5 h 30 sur un objectif de 7 h, dans un anneau de progression.
    - Créneaux libres : 3 créneaux proposés par Revio (sam. 16:00, dim. 10:00, dim. 17:00), +30 XP chacun, lien « Tout planifier ».
    - Révision à deux : Sarah te rejoint à 17:30 en Chimie, série à deux de 9 jours.
4. **Légende** des types d'événements.
5. **Grille de la semaine** : colonnes du lundi 23 au samedi 28, de 8:00 à 19:00. La colonne du jour (vendredi 27) est sur fond lilas, avec son numéro dans une forme encre et un point magenta.
6. **Pied de grille** : synchronisation avec l'ENT (mise à jour il y a 2 h) et totaux de la semaine (26 h de cours, 5 h 30 de révision, 1 contrôle).

**Comportement responsive** : le menu passe au-dessus du contenu sur petit écran, les cartes se répartissent selon la largeur, et la grille défile horizontalement sous 820 px.

## Écran mobile · Ma journée

L'écran suit la journée de vendredi 27 le long d'un fil ondulé, avec le cours en cours mis en avant. De haut en bas :

1. **En-tête** : bouton retour vers l'accueil et sélecteur Jour (actif) / Semaine / Mois.
2. **Titre** : « Vendredi 27 » souligné, avec le résumé « 5 cours · 1 révision · 1 créneau suggéré ».
3. **Bande des 7 jours** (du lundi 23 au dimanche 29) : un point violet sous chaque jour où une révision a été faite, aujourd'hui en encre, samedi en rose avec la mention « DS ».
4. **Fil de la journée** :

| Heure | Événement | Affichage |
| --- | --- | --- |
| 8:00 | SVT, Labo C04 | Ligne compacte, coche violette |
| 10:15 | Philosophie, Salle A21 | Ligne compacte, coche violette |
| 12:00 | Pause déjeuner, 1 h 30 | Texte discret, sans galet |
| 13:30 | Maths, Salle B12 | Ligne compacte, coche violette |
| 15:45 – 17:00 | Histoire-Géo, Salle A14 | Galet entouré de magenta, étiquette 16:26, barre à 55 %, « fin dans 34 min » |
| 17:30 – 19:00 | Révision avec Sarah, Chimie | Galet encre, avatars reliés, série à deux de 9 jours |
| 20:00 | Flashcards pour le DS de Maths (suggéré) | Galet en pointillés, 20 min, +30 XP, bouton « Ajouter » |

5. **Bouton flottant** en bas : « Planifier une révision », en dégradé.

## Écran mobile · Vue du mois

La vue du mois met en avant la série de révision de 17 jours, dessinée comme une bande lilas qui serpente de semaine en semaine. De haut en bas :

1. **En-tête** : bouton retour et sélecteur Jour / Semaine / Mois (actif).
2. **Titre** : « Novembre 2026 » souligné, flèches mois précédent et suivant.
3. **Série** : icône flamme dans une forme magenta, « 17 jours de série · record 23 ».
4. **Calendrier** (semaines du lundi au dimanche, 6 lignes) :
    - Bande lilas sous les jours de la série, du 11 au 27 novembre.
    - 25 novembre : contour violet en pointillés, pour le joker utilisé.
    - 27 novembre : aujourd'hui, forme encre avec un point magenta ; il mène à la vue Ma journée.
    - 28 novembre : forme en dégradé pour le DS de Maths.
    - 29 et 30 novembre : point violet pour une révision prévue.
    - Jours d'octobre et de décembre en grisé.
5. **Légende** : Série, Joker utilisé, Contrôle, Révision prévue.
6. **À venir** :

| Date | Événement | Horaire | Pastille |
| --- | --- | --- | --- |
| Sam. 28 nov. | DS de Maths | 8:00 – 10:00 | Demain |
| Lun. 7 déc. | Contrôle de SVT | 10:00 – 12:00 | J-10 |
| Jeu. 10 déc. | Oral d'anglais | 14:00 – 14:30 | J-13 |

## Accessibilité et règles d'usage

Le design respecte un contraste de 4,5:1 pour le texte et des cibles tactiles d'au moins 44 px.

- Texte secondaire en `#574E6B` sur les galets pastel, et en `#6B6280` sur blanc.
- Texte sur le dégradé : le dégradé se termine sur `#C0157A` (et non `#E11D8F`) pour rester lisible.
- Magenta en texte uniquement en `#C0157A` ; le lime jamais en texte, toujours sous du texte encre.
- Les types d'événements diffèrent par la clarté (pastel, encre, dégradé, pointillés), pas seulement par la couleur.
- Éléments interactifs réels : galets et jours en liens, boutons d'icône avec un libellé accessible, `aria-current` sur aujourd'hui et la vue active.
- La ligne « maintenant » a un libellé accessible (« Maintenant, 16:26 ») ; les formes de décor sont ignorées par les lecteurs d'écran.
- Le dégradé est réservé aux contrôles et aux boutons d'action principaux.

## Points ouverts

- [ ] Quelle source pour les cours : import depuis l'ENT, fichier .ics ou saisie manuelle ?
- [ ] Faut-il dessiner la vue Semaine sur mobile ? Le bouton existe mais l'écran n'est pas encore fait.
- [ ] Comment Revio choisit-il les créneaux suggérés (durée minimale, heures autorisées) ?
- [ ] Où placer l'emploi du temps dans le dock mobile, qui n'a pas d'onglet dédié ?
- [ ] Remplacer les données fictives par les vraies données de l'élève.
