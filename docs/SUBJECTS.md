# Répertoire des matières

`src/modules/academic/domain/subject-catalog.json` (4 544 matières, 2 535 abréviations) sert à reconnaître les
matières dans un document importé (`document-parser.ts`). Il est **généré** par
`scripts/build-subject-catalog.mjs` : ne pas le modifier à la main.

## Ce qu'il fait, et ce qu'il ne fait pas

- Un nom connu reçoit son orthographe complète : `MATHEMATIQUES` → « Mathématiques », `HIST-GEO` →
  « Histoire-géographie » (avec une note « lu « HIST-GEO » »), `ANGLAIS LV1` → « Anglais LV1 ».
- Un nom absent du répertoire **n'est jamais proposé** (D-49, qui remplace D-41), même avec un coefficient ou dans un
  tableau : l'écran dit combien de lignes ont été ignorées, et une vraie matière manquante s'ajoute à la main ou au
  répertoire. Un nom contenant « malus », « compétences », « appréciation », « moyenne », « pôle »… n'est jamais proposé.
- Un nom **mal lu** (photo, OCR) est reconnu s'il ne diffère d'une matière du répertoire que d'une lettre ou deux :
  aucune erreur admise sous 6 lettres, puis 1 erreur jusqu'à 9 lettres, 2 jusqu'à 15, 3 au-delà ; si deux matières sont
  aussi proches, rien n'est proposé. Le nom du répertoire est repris, avec la note « lu « … » ». Un chiffre lu au milieu
  d'un mot (« Phi1osophie ») est corrigé avant la recherche. L'utilisateur vérifie toujours chaque ligne proposée.
- Les mots du document ne sont jamais remplacés par d'autres mots (« des » / « d' »), seulement complétés
  (accents, abréviations).

## Sources

| Source                                                                                          | Matières | Couverture                                                                                   |
| ----------------------------------------------------------------------------------------------- | -------: | -------------------------------------------------------------------------------------------- |
| BCN (Base centrale des nomenclatures, Éducation nationale) : `n_matiere`, `n_langue_vivante`    |    2 319 | Collège, lycée général, technologique et professionnel, CAP, BTS, enseignement agricole      |
| BCN : `n_secteur_disciplinaire_sise`                                                            |  (incl.) | Grandes disciplines universitaires                                                           |
| Programmes nationaux du BUT, arrêté du 15-4-2022 (BO spécial n° 4 du 26-5-2022), annexes 2 à 25 |    1 962 | Titres des ressources et SAÉ des 24 spécialités                                              |
| Liste établie par Revio (`scripts/data/subjects-curated.json`)                                  |      497 | Abréviations des bulletins, prépas, DCG/DSCG, IFSI, santé, droit, éco-gestion, sciences, SHS |

Une matière présente dans plusieurs sources n'est comptée qu'une fois (total 4 544).

- **BCN** : seules les matières ouvertes (sans date de fermeture) sont reprises. Les libellés longs et courts
  (`ED.PHYSIQUE & SPORT.`, `HIGEO`) servent d'abréviations. Le site de consultation de la BCN étant fermé, les
  fichiers viennent du dépôt public indiqué sur https://bcn.depp.education.fr (mis à jour chaque semaine). Licence :
  **à confirmer** auprès de la DEPP avant toute rediffusion du fichier hors de Revio.
- **BUT** : actes officiels publiés au Bulletin officiel. Programmes de 2022 ; les modifications de 2023 ne sont pas
  prises en compte.
- **Liste Revio** : écrite à la main, ce n'est pas une nomenclature officielle. Elle couvre les formations sans
  programme national (licences, écoles) par des intitulés de cours courants : elle ne peut pas être exhaustive.

Les accents manquants de la BCN (« Mathematiques ») sont rétablis à partir des orthographes accentuées trouvées dans
les sources.

## Ajouter des matières et des abréviations

Éditer `scripts/data/subjects-curated.json` (groupe « Compléments pour l'import de relevés » pour les ajouts récents : un nom,
ou `[nom, alias…]`, un alias étant un libellé tel qu'il s'écrit sur un bulletin : `"ens. scient."`, `"llcer anglais"`), puis,
sans télécharger BCN ni BUT :

```bash
node scripts/build-subject-catalog.mjs --curated-only
npx prettier --write src/modules/academic/domain/subject-catalog.json
```

Ce mode est **additif** : il part du catalogue déjà généré et y ajoute la liste de Revio (l'orthographe de Revio l'emporte
sur celle de la BCN). Pour retirer une entrée, relancer la génération complète ci-dessous. Un alias de moins de 3
lettres (« AP », « SI ») n'est pas retenu : trop ambigu.

## Régénérer

```bash
mkdir -p /tmp/bcn /tmp/but
# BCN : télécharger n_matiere.csv, n_langue_vivante.csv et n_secteur_disciplinaire_sise.csv depuis le dépôt public
# (lien sur https://bcn.depp.education.fr) dans /tmp/bcn.
# BUT : les 24 annexes PDF (liens dans le récapitulatif
# https://unpiut.net/information/062022/2-0-Annexe-BUTprogrammesComplets-BO30mai2022.pdf) dans /tmp/but.
node scripts/build-subject-catalog.mjs /tmp/bcn /tmp/but
npx prettier --write src/modules/academic/domain/subject-catalog.json
```

## Limites connues

- Les intitulés de cours des universités et des écoles changent d'un établissement à l'autre : beaucoup ne sont pas
  dans le répertoire (ils restent proposés, avec la note).
- Une abréviation partagée par plusieurs matières officielles n'est développée que si la liste Revio tranche ;
  sinon le nom du document est gardé.
- Le texte des photos et des scans est lu par l'OCR (D-34) : le répertoire aide alors à compléter les noms, mais une
  faute de lecture peut empêcher de reconnaître une matière.
