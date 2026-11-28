# Base des établissements

La table `schools` (lycées, universités, écoles) est chargée par la migration `20261126110100_schools_data.sql`,
**générée** — ne pas la modifier à la main.

Sources (Licence Ouverte Etalab 2.0) :

- Annuaire de l'éducation, Ministère de l'Éducation nationale (`fr-en-annuaire-education`) : lycées ouverts ;
- Principaux établissements d'enseignement supérieur, Ministère de l'Enseignement supérieur
  (`fr-esr-principaux-etablissements-enseignement-superieur`) : universités, écoles, grands établissements.

## Complément (migration `20261128100000_schools_extension.sql`)

Générée par `scripts/build-schools-extension-migration.mjs` — ne pas la modifier à la main. Elle porte la base à
12 578 établissements :

- Onisep, « Idéo-Structures d'enseignement supérieur » : **licence ODbL** (citer la source ; une base dérivée
  diffusée publiquement doit être partagée sous la même licence) ;
- Cartographie des formations Parcoursup 2026, Ministère de l'Enseignement supérieur (Licence Ouverte 2.0), pour
  les établissements absents des autres sources.

L'identifiant est le code UAI. Les structures qui partagent un code (facultés, sites) ou n'en ont pas portent
`ONI<numéro Onisep>`.

```bash
curl -o /tmp/parcoursup.json 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-cartographie_formations_parcoursup/exports/json?select=etab_uai,etab_nom,tc,tf,region,departement,commune&where=annee%3D%222026%22'
curl -L -o /tmp/onisep.json 'https://data.onisep.fr/api/v1/downloads/5fa586da5c4b6/5fa586da5c4b6.json'
node scripts/build-schools-extension-migration.mjs /tmp/onisep.json /tmp/parcoursup.json supabase/migrations/<horodatage>_schools_extension.sql
```

Le script part de la **première** migration de données : pour une mise à jour ultérieure, il faudra l'adapter afin
de tenir compte aussi de ce complément.

Limites : la liste n'est pas exhaustive (par exemple, HETIC et Albert School n'apparaissent dans aucune des deux
nouvelles sources). Un établissement manquant n'empêche rien (le choix est facultatif).

## École absente de la liste

« Mon école n'est pas dans la liste » enregistre un nom libre dans `user_education.custom_school_name` (propriétaire
seul, inclus dans l'export, supprimé avec le compte). Il n'est jamais ajouté à la table `schools`. La migration
doit être appliquée **avant** le déploiement du code qui la lit.

## Mettre à jour

```bash
curl -o /tmp/lycees.json 'https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-annuaire-education/exports/json?select=identifiant_de_l_etablissement,nom_etablissement,type_etablissement,statut_public_prive,code_postal,nom_commune,libelle_departement,voie_generale,voie_technologique,voie_professionnelle,lycee_agricole,etat&where=type_etablissement%20in%20(%27Lyc%C3%A9e%27,%27Lyc%C3%A9e%20professionnel%27)'
curl -o /tmp/sup.json 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-principaux-etablissements-enseignement-superieur/exports/json?select=uai,uo_lib,sigle,type_d_etablissement,secteur_d_etablissement,com_nom,dep_nom'
node scripts/build-schools-migration.mjs /tmp/lycees.json /tmp/sup.json supabase/migrations/<nouvel horodatage>_schools_data.sql
```

Ne jamais modifier une migration déjà fusionnée : une mise à jour est une **nouvelle** migration (le script
utilise `on conflict (id) do nothing` ; prévoir un `update` pour les établissements renommés).
