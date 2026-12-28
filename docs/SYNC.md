# Synchro programmée des notes Pronote / École Directe (D-112)

Revio relit les comptes Pronote et École Directe reliés **toutes les heures, même application fermée**. Une tâche
programmée de Supabase (`pg_cron`) appelle la route `POST /api/cron/school-sync` de Revio. La route :

1. vérifie le code `CRON_SECRET` (sinon 401) ;
2. prend jusqu'à 24 comptes non relus depuis 55 minutes (fonction SQL `claim_school_syncs`, appelable seulement avec
   la clé secrète) ;
3. les relit 4 par 4 pendant 45 secondes au plus ; ceux qui n'ont pas eu le temps passent à l'heure suivante ;
4. ne renvoie que des nombres (`taken`, `synced`, `failed`, `postponed`), jamais un nom, une note ou un message.

Un compte dont le service refuse les identifiants (mot de passe changé, connexion expirée, question de sécurité) est
marqué `needs_relink` : il n'est plus relu automatiquement, pour ne pas bloquer le compte de l'élève, jusqu'à ce qu'il
le reconnecte. Les autres erreurs (serveur qui ne répond pas, limite de connexions) sont retentées l'heure suivante.

Capacité : environ 24 comptes par heure. Au-delà, lancer la tâche plus souvent (par exemple toutes les 15 minutes) :
un compte n'est jamais relu plus d'une fois par 55 minutes.

## Mise en place (une fois)

Prérequis : la migration `20270101100000_school_sync_schedule.sql` est poussée, et `SCHOOL_TOKEN_KEY` est posée
(sans elle, aucune connexion n'existe).

1. **Vercel > Settings > Environment Variables** (Production), puis redéployer :
   - `SUPABASE_SECRET_KEY` : Supabase > Project Settings > API Keys > **Secret key** (`sb_secret_...`).
   - `CRON_SECRET` : un code aléatoire d'au moins 32 caractères, par exemple le résultat de `openssl rand -hex 32`.
2. **Supabase > Database > Extensions** : activer `pg_cron` et `pg_net`.
3. **Supabase > SQL Editor**, en remplaçant `COLLE_ICI_LE_CRON_SECRET` par la même valeur que dans Vercel :

```sql
select vault.create_secret('COLLE_ICI_LE_CRON_SECRET', 'revio_cron_secret');

select cron.schedule(
  'revio-school-sync',
  '7 * * * *',
  $$
  select net.http_post(
    url := 'https://revio-six.vercel.app/api/cron/school-sync',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'revio_cron_secret'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
```

Le code reste dans le coffre de Supabase (Vault), jamais dans le dépôt. La tâche tourne à la 7ᵉ minute de chaque heure.

## Vérifier, arrêter

- Dernières exécutions : `select * from cron.job_run_details order by start_time desc limit 5;`
- Réponses de Revio : `select status_code, content from net._http_response order by created desc limit 5;`
  (`200` avec les nombres ; `401` : le code diffère de Vercel ; `503` : une variable manque dans Vercel).
- Arrêter : `select cron.unschedule('revio-school-sync');`
- Changer le code : `select vault.update_secret((select id from vault.secrets where name = 'revio_cron_secret'), 'NOUVEAU');`
  puis la même valeur dans Vercel.
