# Migrations Supabase : mise à jour automatique de la base (D-113)

Le code part sur Vercel à chaque fusion dans `main`, mais la base Supabase ne change que quand quelqu'un lance
`supabase db push`. Le workflow `.github/workflows/db-migrations.yml` fait ce `db push` tout seul, après chaque
fusion qui ajoute une migration dans `supabase/migrations/`.

## Mise en place (une fois, par un fondateur qui a accès au projet Supabase)

Dans GitHub, onglet **Settings > Secrets and variables > Actions > New repository secret** :

| Secret                  | Obligatoire | Où le trouver                                                                                |
| ----------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN` | oui         | Supabase > avatar > **Account preferences > Access Tokens > Generate new token**             |
| `SUPABASE_PROJECT_REF`  | oui         | Supabase > **Project Settings > General > Reference ID** (20 lettres)                        |
| `SUPABASE_DB_PASSWORD`  | non         | Mot de passe de la base (**Project Settings > Database**). Sans lui, la CLI passe par l'API. |

Une fois enregistrés, plus personne ne peut relire ces secrets dans GitHub : seul le workflow s'en sert. Ils ne vont
jamais dans le dépôt, ni dans `.env.example`, ni dans un message.

Sans ces secrets, le workflow s'arrête après une ligne « Secrets … not set: nothing pushed » et reste vert : rien
n'est envoyé.

## Ce que fait le workflow

1. Il rejoue toutes les migrations et les cas RLS sur une base vide (`npm run test:db`, comme la CI).
2. Il affiche la liste des migrations à appliquer (`db push --dry-run`).
3. Il les applique (`db push --yes`), dans l'ordre, et seulement celles qui manquent dans
   `supabase_migrations.schema_migrations`.

Il tourne après chaque fusion qui touche `supabase/migrations/**`, jamais sur une PR, et jamais deux fois en même
temps. Il ne crée ni ne supprime de données de démo (`--include-seed` n'est pas passé).

## Rattraper les migrations déjà fusionnées

La première fois, après avoir mis les secrets : **Actions > Database migrations > Run workflow** (branche `main`).
Il applique tout ce qui manque, par exemple la photo de fin de séance (`20261229100000_post_photos`), Pronote,
École Directe et la synchro programmée.

## Si le workflow échoue

- **À l'étape « dry run »** : rien n'a été appliqué. Lire le message. Cas fréquent : une migration a été collée à
  la main dans le SQL Editor, sans passer par `db push`. Elle existe dans la base, mais pas dans l'historique, donc
  la CLI veut la rejouer. Ne pas forcer : en parler entre fondateurs, puis réparer l'historique avec
  `npx supabase migration repair --status applied <version>` (seulement si la migration est vraiment déjà en base).
- **À l'étape « Apply »** : la CLI s'arrête à la première migration qui échoue. Celles d'avant restent appliquées,
  celles d'après ne sont pas lancées. Lire le message, puis vérifier l'état de la base avec la requête ci-dessous.
  Corriger avec une **nouvelle** migration (`npm run db:new <nom>`), jamais en modifiant celle qui est fusionnée.

## Vérifier à la main

Dans le SQL Editor de Supabase :

```sql
select version from supabase_migrations.schema_migrations order by version desc limit 5;
```

La première ligne doit être le nom (la date) de la dernière migration de `supabase/migrations/`.
