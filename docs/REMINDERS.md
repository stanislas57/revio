# Rappels quotidiens par notification web (D-131)

Un élève peut activer, dans **Profil > Rappel quotidien**, une notification par jour au plus, à l'heure qu'il choisit
(16 h à 21 h). Elle n'arrive que s'il n'a pas encore terminé de séance ce jour-là (dans son fuseau horaire), et ne
contient jamais de note. C'est gratuit : les notifications web passent par le service du navigateur (Chrome, Firefox,
Safari), sans compte ni abonnement.

Fonctionnement :

1. En activant le rappel, le navigateur demande l'autorisation, puis Revio garde l'adresse de notification de ce
   navigateur et ses deux clés publiques (table `push_subscriptions`, propriétaire seul).
2. Une tâche programmée de Supabase (`pg_cron`) appelle `POST /api/cron/reminders` toutes les heures.
3. La route vérifie `CRON_SECRET`, prend les rappels dus (fonction SQL `claim_daily_reminders`, appelable seulement avec
   la clé secrète), les marque envoyés pour la journée, puis envoie les notifications. Une adresse que le navigateur a
   abandonnée (404 / 410) est effacée. Elle ne renvoie que des nombres (`due`, `sent`, `failed`, `removed`).

Sur iPhone, Safari n'accepte les notifications web que si Revio est ajouté à l'écran d'accueil (iOS 16.4 et plus).

## Mise en place (une fois)

Prérequis : la migration `20270103100000_daily_reminders.sql` est poussée, et la synchro programmée est déjà en place
(`SUPABASE_SECRET_KEY`, `CRON_SECRET`, `pg_cron`, `pg_net` et le secret `revio_cron_secret` du coffre : voir
docs/SYNC.md).

1. Sur un ordinateur : `npx web-push generate-vapid-keys`. Garder les deux lignes pour l'étape suivante, ne les coller
   nulle part ailleurs.
2. **Vercel > Settings > Environment Variables** (Production), puis redéployer :
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` : la clé publique (« Public Key »).
   - `VAPID_PRIVATE_KEY` : la clé privée (« Private Key »). Secrète.
   - facultatif, `VAPID_SUBJECT` : une adresse de contact `mailto:…` de l'équipe (par défaut l'URL du site).
3. **Supabase > SQL Editor** :

```sql
select cron.schedule(
  'revio-daily-reminders',
  '2 * * * *',
  $$
  select net.http_post(
    url := 'https://revio-six.vercel.app/api/cron/reminders',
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

La tâche tourne à la 2ᵉ minute de chaque heure. Changer de clés VAPID coupe les rappels déjà activés : chaque élève
devra réactiver le sien.

## Vérifier, arrêter

- Réponses de Revio : `select status_code, content from net._http_response order by created desc limit 5;`
  (`200` avec les nombres ; `401` : le code diffère de Vercel ; `503` : une variable manque dans Vercel).
- Arrêter : `select cron.unschedule('revio-daily-reminders');`
