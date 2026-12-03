# « Ma forêt » — fiche de la première version

Statut : **PR 1 (la forêt) codée ; PR 2 (retrait du village) à faire.** Les seuils et les essences sont des conventions Revio, modifiables.

## But

Rendre l'effort visible : chaque séance de révision plante un arbre, la forêt grandit et donne envie de revenir.
Elle **remplace « Mon village »**.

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

- **Aucune nouvelle table** : la forêt se calcule à partir des séances terminées (`study_sessions`). Rien à écrire
  côté client, et l'export comme la suppression de compte couvrent déjà ces données.
- Les séances déjà faites plantent leurs arbres dès le premier jour.
- Règles pures et testées dans `src/modules/forest/domain/` (taille, grâce, essences, regroupement par mois).
- Lecture dans `src/modules/forest/server/`, avec `requireUser()`. Charger toute l'histoire par pages : une lecture
  simple peut être tronquée par la limite de lignes de Supabase.
- La série utilise `gamification/domain/streak.ts`, sans la modifier.

## Sort du village

| Élément                            | Décision proposée                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| XP et niveaux des élèves           | inchangés : les achats n'ont jamais débité le journal d'XP (D-65)                 |
| Bonus d'XP des bâtiments (D-67)    | arrêté par une nouvelle migration qui réécrit `finish_study_session`              |
| Bonus déjà gagnés                  | conservés ; toujours exclus du classement de la semaine                           |
| Achat de bâtiments (`village_buy`) | droit d'exécution retiré                                                          |
| Table `village_purchases`          | conservée (aucune donnée détruite), toujours exportée et supprimée avec le compte |
| Page `/profil/village`             | redirige vers `/profil/foret`                                                     |
| Bâtiments construits               | ne sont plus affichés : à annoncer aux élèves concernés                           |

Les anciennes migrations ne sont pas modifiées.

## Livraison

1. **PR 1 — La forêt** : règles, page, arbre pendant et en fin de séance.
2. **PR 2 — Retrait du village** : écrans, bonus, migration, tests.

Le module `village` appartient à Charles : le signaler dans la PR 2. Consigner la décision dans `DECISIONS.md`.

## Vérifications attendues

- Tests Vitest : 9, 10, 24, 25, 44 et 45 min ; grâce ; pauses ; passage de minuit ; fuseau ; série cassée puis refaite.
- `scripts/test-rls.mjs` : plus d'achat possible, plus de bonus sur une nouvelle séance, forêt d'autrui illisible.
- Playwright : séance terminée → arbre visible ; arrêt anticipé → aucun arbre ajouté.
- `npm run check` avant chaque PR.

## Limites connues

- La forêt étant calculée, supprimer une séance retire son arbre ; changer de fuseau peut déplacer un arbre rare.
- Un chrono libre laissé tourner donne un grand arbre sans révision réelle, comme il donne déjà de l'XP.

## Hors de cette version

Boutique, multiplicateur, classement ou partage de forêts, essence par matière, notifications.

## Comment savoir si ça marche

Comparer, avant et après, la part des élèves qui refont une séance dans les 7 jours. Avec peu d'utilisateurs,
demander aussi à cinq élèves ce qu'ils regardent dans leur forêt.
