# « Ma forêt » — fiche de la première version

Statut : **codée (décision D-70).** Elle remplace la boutique et le bonus de D-69. Les seuils et les essences sont des
conventions Revio, modifiables.

## But

Rendre l'effort visible : chaque séance de révision plante un arbre, la forêt grandit et donne envie de revenir.
Elle remplace « Mon village » (D-65) puis la forêt à acheter (D-69).

## Règles

| Temps révisé dans la séance (pauses exclues) | Résultat    |
| -------------------------------------------- | ----------- |
| moins de 10 min                              | aucun arbre |
| 10 à 24 min                                  | pousse      |
| 25 à 44 min                                  | arbre       |
| 45 min et plus                               | grand arbre |

- **Séance prévue arrêtée avant la fin** : seul l'arbre en cours meurt. La forêt existante ne perd rien.
  Même règle que l'XP (D-66), avec la même minute de grâce.
- **Grâce et taille** : une séance de 45 min terminée à 44 min donne bien un grand arbre (la durée prévue compte).
- **Chrono libre** : « Terminer » plante l'arbre correspondant au temps passé.
- **Une séance, un arbre.** Un très long chrono ne donne pas plus qu'un grand arbre.
- Aucun arbre ne s'achète, ne se perd ou ne se fane avec le temps.

## Série et arbres rares

La série ne change pas (un jour compte à partir de 10 min, D-15). Aucun multiplicateur.

| Jour de série atteint | Le premier arbre de ce jour devient |
| --------------------- | ----------------------------------- |
| 3e                    | cerisier                            |
| 7e                    | érable rouge                        |
| 21e                   | séquoia                             |

Une série cassée ne détruit rien. En la reconstruisant, on peut regagner les mêmes essences.

Un arbre ordinaire prend l'un de cinq dessins (chêne, peuplier, sapin enneigé, bouleau, pin parasol). C'est
décoratif : cela ne change ni sa taille ni ce qu'il faut pour le planter.

## Écrans

1. **Pendant la séance** : l'arbre pousse (pousse, arbre, grand arbre) et le prochain palier est indiqué.
2. **Arrêt anticipé** : « Ton arbre en cours va mourir et tu perds l'XP de cette séance. Ta forêt reste. »
   « Continuer » en premier et déjà actif.
3. **Fin de séance** : l'arbre planté apparaît ; mention spéciale s'il est rare.
4. **Ma forêt** (`/profil/foret`, accessible depuis Profil et Réviser) : tous les arbres, groupés par mois, du plus
   récent au plus ancien. Toucher un arbre affiche la date, la durée et la matière.
5. **Forêt vide** : un bouton « Plante ton premier arbre » qui mène à Réviser.

La forêt est **privée** : rien de nouveau n'est visible par les amis, et la matière reste réservée à son propriétaire.

Dessins en SVG faits dans le code, aucune dépense. Chaque arbre a un équivalent texte ; les animations respectent
`prefers-reduced-motion`. Ne pas reprendre le nom ni les visuels de l'application Forest.

## Technique

- **Aucune nouvelle table** : la forêt se calcule à partir des séances terminées (`study_sessions`).
- Les séances déjà faites plantent leurs arbres dès le premier jour.
- Règles pures et testées dans `src/modules/forest/domain/` ; lecture paginée dans `server/`, avec `requireUser()`.
- La série utilise `gamification/domain/streak.ts`, sans la modifier.

## Ce qui disparaît (D-69)

| Élément                  | Décision                                                                          |
| ------------------------ | --------------------------------------------------------------------------------- |
| XP et niveaux des élèves | inchangés : les achats n'ont jamais débité le journal d'XP                        |
| Bonus d'XP               | arrêté par la migration `20261204110000_automatic_forest.sql`                     |
| Bonus déjà gagnés        | conservés ; toujours exclus du classement de la semaine                           |
| Achat d'arbres           | fonctions supprimées                                                              |
| Table `forest_trees`     | conservée (aucune donnée détruite), toujours exportée et supprimée avec le compte |
| Arbres achetés           | ne sont plus affichés : à annoncer aux élèves concernés                           |

## Mise en ligne

Appliquer la migration à la vraie base. Sans elle, le bonus continue d'être versé par la base.

## Limites connues

- La forêt étant calculée, supprimer une séance retire son arbre ; changer de fuseau peut déplacer un arbre rare.
- Un chrono libre laissé tourner donne un grand arbre sans révision réelle, comme il donne déjà de l'XP.

## Hors de cette version

Boutique, multiplicateur, classement ou partage de forêts, essence par matière, notifications.
