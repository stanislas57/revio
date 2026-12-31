# Décisions

Journal des décisions. Une entrée par décision : date, décision, raison, statut.
Toute décision qui change la stack, la structure, la sécurité ou implique une dépense doit être
validée par Stan **et** Charles.

## Validées

### 2026-11-25 — Stack

Next.js (App Router) + TypeScript strict + Tailwind + shadcn/ui, Supabase (Postgres, Auth, Realtime,
RLS, migrations via Supabase CLI), Vercel, Zod, Vitest, Playwright, Lucide, Recharts.
Pas de FastAPI, Redis, Docker, Stripe. Coût visé 0 €. Monolithe modulaire.

### 2026-11-25 — Répartition

Stan : module académique et tableau de bord Accueil. Charles : Focus, XP, streak, social.

## Prises pendant la mise en place du squelette (à relire par les fondateurs)

1. **Next.js 16.4 sans `cacheComponents`.** Le gabarit l'activait par défaut ; désactivé pour éviter
   les contraintes `<Suspense>` autour de l'authentification. Réversible.
2. **Connexion e-mail + mot de passe** (et non lien magique) : le service d'e-mail gratuit de Supabase
   est très limité en nombre d'envois, un lien magique à chaque connexion bloquerait vite la démo.
3. **Mot de passe : 8 caractères minimum.**
4. **Profils lisibles par tous les utilisateurs connectés** (pseudo, nom affiché, avatar) pour pouvoir
   rechercher et ajouter des amis. Aucune donnée sensible dans `profiles`.
5. **Notes et matières strictement privées**, aucune option de partage pour l'instant.
6. **Séances Focus partagées aux amis par défaut** (`visibility = 'friends'`), pour que le fil
   fonctionne sans réglage. Le partage n'expose pas la matière. ⚠️ À valider : l'alternative
   « privé par défaut » est plus protectrice (utilisateurs mineurs).
7. **XP en journal ajout seul**, jamais écrit par le client ; idempotence par
   `unique (user_id, idempotency_key)`. Le streak se dérive des séances / transactions
   (clé `streak:<date>`), pas de table dédiée pour l'instant.
8. **Pas de table `planning` / examens** dans la migration initiale (hors démo).
9. **Tests RLS sans Docker** via PGlite (Postgres compilé en WebAssembly) plutôt que `supabase start`.
10. **Moyenne pondérée** : notes ramenées sur 20, moyenne par matière pondérée par le coefficient de la
    note, moyenne générale pondérée par le coefficient de la matière, matières sans note ignorées, aucun
    arrondi dans le calcul. Convention Revio, **pas une règle officielle** d'établissement.
11. **Clé Supabase « publishable »** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, format `sb_publishable_…`)
    plutôt que l'ancienne clé `anon`. Les deux fonctionnent ; adapter si le projet ne propose que `anon`.

## Proposées par l'audit du 25/11/2026 (à valider par Stan **et** Charles)

Statut : **proposées**. Elles deviennent « validées » quand les deux fondateurs ont approuvé la PR
qui les contient. D-12 et D-20 impliquent ensuite une mise à jour de `CLAUDE.md`.

### D-12 — Répartition v2 (remplace « 2026-11-25 — Répartition »)

Stan : architecture, base, migrations, RLS, auth, `domain/` et `server/` de **tous** les modules
(y compris Focus, gamification, social), écrans académiques, agenda, simulateur, intégration,
déploiement. Charles : `components/` des modules `focus`, `gamification`, `social`, landing page,
profil social, animations, identité visuelle, responsive de ses écrans. Raison : nouveau cahier des
charges de Stan (67 % / 33 %). La table « Propriété des modules » de `CLAUDE.md` est à mettre à jour.

### D-13 — Forme des contrats

Pas d'API REST : types TypeScript dans `src/modules/<m>/contracts.ts`, fixtures dans `fixtures.ts`,
lectures par requêtes serveur, écritures par Server Actions renvoyant `ActionResult<T>`, écritures
sensibles (durées, XP, publications) dans des fonctions SQL `security definer`. Raison : cohérent avec
l'architecture existante, zéro service en plus, typé de bout en bout. Détail : `API_CONTRACTS.md`.

### D-14 — Barème XP de la démo

1 XP par minute, 5 minutes minimum, 180 minutes comptées au plus par séance, 300 XP de durée par jour,
objectif du jour +50 (30 min par défaut), paliers de streak +100 (7 j), +250 (21 j), +500 (30 j).
Bonus « séance planifiée » (+20) après la démo. Règles centralisées dans `gamification/domain/` et
recopiées dans la fonction SQL (une seule source à terme : table `xp_rules`, P1). Convention Revio.

### D-15 — Validation d'un jour de streak

Un jour compte s'il cumule au moins 10 minutes de séances terminées. Le jour est celui de la fin de
séance dans le fuseau de l'utilisateur (`profiles.timezone`, `Europe/Paris` par défaut). Gels de streak
et jours de repos : P1.

### D-16 — Matière visible dans le fil

Par défaut **non partagée** (cohérent avec la décision 6) ; l'utilisateur peut l'activer. La matière est
copiée dans la publication au moment de la fin de séance, la table `subjects` reste privée.

### D-17 — Horodatages des séances écrits par le serveur uniquement

Le client ne peut plus modifier `started_at`, `ended_at`, `status` de `study_sessions` (droits par colonne
retirés) ; tout passe par `start/pause/resume/heartbeat/cancel/finish_study_session`. Raison : sinon un
utilisateur peut déclarer une séance de 10 h et obtenir l'XP correspondante.

### D-18 — Fil et statistiques publiques

Table `posts` créée par `finish_study_session` (unique par séance, pas de note scolaire) et table
`user_stats` (XP total, streak, record, minutes totales) lisible par soi et ses amis. Raison : les amis ne
peuvent pas lire `xp_transactions` ni `subjects` (RLS propriétaire), il faut des données publiques dédiées.

### D-19 — Amis en révision sans temps réel pour la démo

Heartbeat toutes les 60 s, actualisation toutes les 30 s, hors ligne après 3 min sans heartbeat.
Supabase Realtime plus tard si besoin.

### D-20 — Organisation Git

On garde la convention de `CLAUDE.md` (`stan/<sujet>`, `charles/<sujet>`, `fix/<sujet>`) plutôt que
`feature/stanislas-*`. Pas de branche `develop` : `main` est protégée (PR + CI obligatoires), fusion en
« squash ». Seul Stan écrit des migrations. Un seul ajout de dépendance par PR, annoncé.

### D-21 — Périmètre de la démo du 30/11

Dedans : compte + pseudo, matières, notes, moyenne, simulateur simple, Focus (libre et compte à
rebours), XP, niveaux, streak, amis, fil des séances, réaction. Dehors (marqué `NotImplemented`) :
agenda, planning, trophées, classements, ligues, défis, notifications, paiements, Google, temps réel.

### D-22 — Suppression de compte et export sans clé secrète

La suppression passe par la fonction SQL `delete_my_account()` (`security definer`, supprime la ligne
`auth.users` de l'appelant, tout le reste part en cascade) : aucune clé `service_role` dans l'application.
L'export est une route `GET /profil/export` en lecture seule, filtrée sur le compte connecté. Deux réglages
privés ajoutés (S-15), appliqués par la base : `show_live_status` (RLS des séances en cours) et
`default_visibility` (utilisée par `start_study_session`). La valeur par défaut reste « amis » : la décision
« privé par défaut » (point 6) reste ouverte. À valider par Charles (fichier partagé).

### D-23 — Design system Revio (remplace les anciens jetons de marque)

Décidé par Charles à partir des maquettes « Revio, ADN d'interface » (`design/revio-adn/`). Remplace la couleur
de marque violet magenta (D-« design-tokens ») par la palette violet `#7B2FF7`, magenta, encre `#1A1030`, lilas,
lime réservé aux gains d'XP et dégradé réservé à la présence des amis, aux kudos et au bouton « Réviser ».
Polices : Space Grotesk (titres, chiffres) et Inter (texte), SIL OFL, auto-hébergées par `next/font`.

- **Contrastes** : les valeurs du brief ont été mesurées ; trois paires étaient sous le seuil AA, des jetons
  complémentaires sont ajoutés au lieu de modifier les valeurs d'origine (voir `docs/design-system.md`).
- **Mode sombre** : le brief n'en définit pas ; il est dérivé des surfaces encre.
- **Licences** : uniquement des sources gratuites autorisant l'usage commercial (shadcn/ui, Magic UI, Animate UI,
  Motion Primitives, Motion, Lucide, canvas-confetti, uiverse.io, React Bits sans la version Pro). **Pas
  d'Aceternity UI** (licence qui interdit de redistribuer le code) ni de code AGPLv3. Notices dans
  `THIRD_PARTY_NOTICES.md`.
- **Dépendances** (une par PR, D-20) : `motion` (PR 1), `canvas-confetti` (PR 2).
- **Périmètre** : les écrans branchés gardent leurs routes et leurs données ; les fonctions du design qui
  n'existent pas dans le produit (fiches, quêtes, jokers, binôme, ligue, classe, salles d'étude) sont des pages de
  démonstration marquées `MockBadge`.
- `CLAUDE.md` demande l'accord des deux fondateurs pour une refonte : la refonte a été mise en production sur décision de Charles, **sans attendre la confirmation de Stan** (PR #43, #44 et #45). Stan peut la contester ou la modifier : tout est dans ces trois PR.

### D-24 — Charte graphique bêta 01 (remplace la palette de D-23)

Décidé par Charles, qui a fourni la « Charte graphique & interface produit, version bêta 01 »
(`design/charte-beta-01.pdf`), avec la consigne de remplacer le design précédent. Palette : Revio Purple
`#6950EE`, Electric Lime `#D6FA72` (XP, récompenses), Cream White (landing), Cloud White (application), Midnight
Black `#181921`, Soft Purple, Success Green, Streak Orange, Social Pink. Police : **Inter seule** (Space Grotesk
est retirée). Thème sombre : celui de la charte (`#14141E`, `#20202C`, `#303041`).

- **Ce qui ne change pas** : l'architecture, les routes, les données, le backend, les composants de
  `src/components/revio/` (restylés, mêmes API) et les règles de D-23 (licences, anti-pression, une dépendance
  par PR). Aucune dépendance ajoutée, aucune retirée.
- **Contrastes** : les valeurs de la charte sont gardées ; sa note d'accessibilité est appliquée (`#656371`,
  `#5840D8`, citron jamais en texte). Où une couleur de la charte n'est qu'un fond (rose, orange, vert, rouge),
  un jeton de texte AA l'accompagne. Détail mesuré dans `docs/design-system.md`.
- **Navigation** : les entrées de la barre latérale de la charte, sur les routes existantes. « Ma ligue » devient
  « Classement » : les ligues (divisions, podium) n'existent pas ; la page est le classement entre amis.
- **Landing** : titre et boutons de la charte (« Moins de stress. Plus de progrès. », « Rejoindre la bêta »,
  « Explorer la démo »). Le titre reste provisoire tant que les deux fondateurs ne l'ont pas validé.
- **Ce que la charte montre sans que le produit le fasse** (ses maquettes sont fictives, la charte le dit) :
  ligues, podium, XP par séance « +50 XP », publications automatiques. Rien de cela n'est ajouté ici.
- `CLAUDE.md` demande l'accord des deux fondateurs pour une refonte : cette mise à jour est faite sur décision
  de Charles, **sans attendre la confirmation de Stan**. Stan peut la contester dans la PR.

### D-25 — Tout gratuit pour l'instant, publicité plus tard (décidée par Stan le 27/11/2026, sans relecture de Charles)

- **Pas d'offre payante** : aucun Premium ni Stripe pour le moment. Tout Revio est en accès complet et gratuit.
- **Publicité** : des pages ou emplacements de pub pourront être intégrés plus tard. Rien n'est branché aujourd'hui.
- **À trancher avant d'intégrer de la pub** : régie choisie, consentement cookies (RGPD), et public potentiellement
  mineur (pas de pub ciblée ni de traçage de mineurs). L'offre Vercel Hobby (usage non commercial) est à revoir
  dès qu'une pub rapporte de l'argent.

### D-26 — École choisie et import de documents (décidée par Stan le 26/11/2026, sans relecture de Charles)

Numérotée D-24 par erreur jusqu'au 27/11/2026 (doublon avec la charte bêta), renumérotée lors de l'audit.

- **Base d'écoles** : table publique `schools` (5 853 établissements) chargée par migration depuis deux jeux de
  données ouverts, Licence Ouverte Etalab : annuaire de l'éducation (lycées) et principaux établissements
  d'enseignement supérieur (65 universités, 180 écoles et grands établissements). Elle ne couvre pas tous les
  établissements privés, CFA ni BTS hors lycée : dit dans l'interface. Régénération : `docs/SCHOOLS.md`.
- **Confidentialité** : l'école choisie est dans `user_education` (propriétaire seul, jamais visible des amis,
  supprimée avec le compte, incluse dans l'export). Aucune donnée supplémentaire n'est exigée : tout est facultatif.
- **Import de documents sans IA** : PDF avec texte, CSV ou texte collé, lu **en mémoire** sur le serveur puis
  jeté (jamais stocké). Règles de lecture pures et testées (`document-parser.ts`). Le résultat est une
  **proposition** que l'utilisateur corrige ligne par ligne avant tout enregistrement. Les scans et photos ne
  sont pas lus (pas d'OCR) ; une API d'IA payante reste exclue sans l'accord des deux fondateurs.
- **Dépendance ajoutée** : `unpdf` (MIT, gratuit) pour extraire le texte d'un PDF. Réglage partagé :
  `serverActions.bodySizeLimit = 5mb` dans `next.config.ts` (fichier de 4 Mo maximum, revérifié côté serveur).
- **Modifié le 29/11/2026** : le fichier est désormais lu **dans le navigateur** (25 Mo et 30 pages au maximum) et
  seul son texte est envoyé au serveur. Un relevé photographié de 16 Mo affichait la page d'erreur générale : l'envoi
  dépassait la limite d'une requête et échouait avant notre code. Le réglage `bodySizeLimit` est retiré. Les scans
  et photos ne sont toujours pas lus.
- **Pas de nouvelle porte d'entrée** : la carte « Personnalise Revio » de l'Accueil est facultative et ne bloque rien.

### D-27 — Violet profond à la place du noir, ADN « organique » commun (décidée par Charles le 27/11/2026, sans relecture de Stan)

- **Plus de noir comme surface.** Le noir (`--revio-midnight`) ne sert plus que de **couleur de texte** (titres, texte sur les
  remplissages citron, rose, orange). Les surfaces sombres (onglet actif, pastille d'aujourd'hui, créneaux de révision)
  passent au **Violet profond** `#332A8F` (`--revio-deep`, texte blanc 11,24:1 ; `#4A3DBB` en thème sombre, texte blanc 7,85:1).
- **Contrôles et examens** : dégradé violet Revio vers rose profond (`--revio-exam-gradient`, texte blanc 5,27:1 au minimum).
- **Même ADN partout** (issu du design « Emploi du temps organique ») : soulignement ondulé rose sous chaque titre de page
  (`WavyUnderline`), cartes aux coins irréguliers (`Card`), deux formes douces en fond de page (`PageBlobs`), pastille
  organique du menu actif. Aucune nouvelle police : Inter seule (D-24).
- Le menu passe à **quatre entrées** (Accueil, Social, Notes, Agenda) avec une catégorie **Notes** (décision de Charles, sans
  accord préalable de Stan), en place avec la PR des écrans Notes. Le profil, les statistiques et le classement n'ont plus
  d'entrée : carte du menu et avatar pour le profil, lien du profil pour les statistiques, lien de Social pour le classement.

### D-28 — Base d'écoles complétée avec l'Onisep et Parcoursup (décidée par Stan le 28/11/2026, sans relecture de Charles)

- La table `schools` passe de 5 853 à 12 578 établissements (complète D-26). Elle n'est toujours pas exhaustive.
- Les données Onisep sont sous **licence ODbL** : source citée dans l'interface et dans `THIRD_PARTY_NOTICES.md` ;
  une base d'écoles dérivée diffusée publiquement doit être partagée sous la même licence.
- La recherche classe d'abord les noms qui commencent par la requête, puis les mots entiers, puis les noms les
  plus courts.

### D-29 — Menu en haut par défaut (décidée par Stan le 28/11/2026, sans relecture de Charles)

- Une fois connecté, le menu est par défaut en barre horizontale en haut, sur ordinateur comme sur mobile (plus de
  barre inférieure par défaut). La barre latérale reste disponible dans Réglages > Apparence.
- Un choix déjà enregistré par un utilisateur est conservé.

### D-30 — Serveur Vercel à Dublin, près de la base (décidée par Stan le 29/11/2026, sans relecture de Charles)

- `vercel.json` place les fonctions dans la région `dub1`. Elles tournaient à Washington (`iad1`) alors que la base
  Supabase est en Irlande (`eu-west-1`) : chaque lecture ou écriture traversait l'Atlantique. Concerne tout le site.
  Une seule région, dans l'offre gratuite : aucune dépense.
- La recherche d'école passe par `GET /profil/ecoles` (annulable, 150 ms de pause de frappe) au lieu d'une Server
  Action par lettre.
- Questionnaire : l'option « Non-binaire ou autre » est retirée (restent deux réponses et « Je ne veux pas
  répondre »). Une ancienne réponse `non_binary` est lue comme vide ; la base n'est pas modifiée.

### D-31 — La moyenne et la note à viser passent en premier (demandée par Stan le 29/11/2026, sans relecture de Charles)

- L'usage premier de Revio, partout sur le site : calculer sa moyenne et la note à viser à la prochaine évaluation.
  Focus, social, XP et agenda viennent en soutien.
- Le titre « Calcule ta moyenne. Sache quelle note viser. » remplace « Moins de stress. Plus de progrès. » sur la
  page publique et sur l'Accueil connecté (provisoire, pas un slogan officiel).
- Menu : Notes passe juste après Accueil (Accueil, Notes, Social, Agenda), ce qui modifie l'ordre de D-27.
- Aucune règle de calcul ne change, et la page ne promet pas de valider l'année.

### D-32 — Première page publique pour le référencement (décidée par Stan le 29/11/2026)

- `/calculateur/note-a-viser` : calcul de la note à viser sans compte. Tout se fait dans le navigateur, rien
  n'est envoyé ni enregistré ; même calcul que le simulateur connecté (`requiredGrade`), convention Revio affichée.
- `sitemap.xml` et `robots.txt` ajoutés : seules la page d'accueil et le calculateur sont proposés à l'indexation,
  les écrans connectés, invitations et pages internes sont exclus.
- URL du site : `NEXT_PUBLIC_SITE_URL` si défini (futur domaine), sinon l'URL de production fournie par Vercel.
- Pas de publicité à ce stade (voir la question Vercel Hobby dans « Ouvertes »).

### D-33 — Couleurs et typographie exactes du design, sauf le noir (décidée par Charles le 29/11/2026, sans relecture de Stan)

Charles a fourni l'archive de design « Emploi du temps, Social, Notes » et demandé de la reproduire exactement, en ne
remplaçant que le noir. Réponses données à nos questions :

- **Couleurs** : celles du design (violet `#7B2FF7`, magenta `#E11D8F`, lavande `#F6F1FF`, citron `#C6F432`, texte
  `#1A1030`), **sauf le noir**, remplacé par le Violet profond `#332A8F` (D-27). **Remplace la palette de la charte bêta
  01 (D-24)**, sur tout le site, landing comprise (qui garde son fond crème). Le magenta `#E11D8F` fait 4,4:1 en texte :
  il reste décoratif, le texte magenta est `#C0157A` (5,79:1). La bordure des champs reste à 3,67:1 (WCAG 1.4.11) au lieu
  du `#E7DDFB` du design (1,3:1). Mesures dans `docs/design-system.md`.
- **Typographie** : Space Grotesk pour les titres, les chiffres et les grands boutons, Inter pour le texte courant
  (remplace « Inter seule » de D-24). Gratuite (SIL OFL), auto-hébergée par `next/font`, licence dans
  `THIRD_PARTY_NOTICES.md`. Aucune dépense.
- **Boutons et champs plats** à coins organiques irréguliers (plus de boutons « 3D »), comme le design.
- **Menu** : le panneau latéral et la barre mobile flottante ont l'apparence exacte du design. **Les choix de Stan sont
  gardés** : menu en haut par défaut (D-29) et ordre Accueil, Notes, Social, Agenda (D-31).
- **Fonctions du design absentes de l'application** : celles qui se calculent avec les données existantes ou demandent une
  petite migration sont ajoutées avec l'Agenda et Notes ; binôme, groupes, ligue, duel express et fiches partagées le seront
  ensuite, une PR chacune, avec leur table, leur RLS et leurs tests. **La synchronisation avec un ENT est exclue**
  (intégration externe avec les établissements).

## Ouvertes

Revues lors de l'audit du 27/11/2026.

- Région du projet Supabase (UE recommandée, RGPD) : à confirmer dans le tableau de bord Supabase, non visible
  depuis le dépôt.
- Visibilité par défaut des séances (point 6) : toujours `friends` par défaut ; le réglage existe depuis S-15
  (#41), le choix du défaut reste à valider (utilisateurs mineurs).
- Offre Vercel Hobby réservée à un usage non commercial : à revoir avant toute publicité (D-25).
- Confirmation d'e-mail : désactivée ou non sur le projet Supabase hébergé ? Non vérifié depuis le dépôt ;
  à confirmer dans le tableau de bord Supabase.
- Dépôt GitHub **public** (constaté le 27/11/2026 avec `gh repo view`) alors qu'il était prévu privé : à confirmer.

## Refermées lors de l'audit du 27/11/2026

- Pseudo obligatoire avant Social : **en place** (S-04, #21).

### D-33 — Répertoire des matières pour lire les relevés (demandé par Stan le 29/11/2026, sans relecture de Charles)

- **Fichier généré** `subject-catalog.json` (4 521 matières) à partir de la BCN (Éducation nationale), des programmes
  nationaux du BUT et d'une liste écrite par Revio. Pas de table en base : il ne sert qu'à l'analyse, côté serveur.
- **Il aide, il ne filtre pas** : une matière inconnue est proposée avec une note. Les abréviations des bulletins sont
  développées et signalées. Détails, sources et limites : `docs/SUBJECTS.md`.
- **Licence BCN à confirmer** avant toute rediffusion du fichier hors de Revio.

### D-34 — Lecture des photos et des scans (OCR) dans le navigateur (demandé par Stan le 29/11/2026, sans relecture de Charles)

- **Librairie ajoutée** : `tesseract.js` 7.0.0 et ses données françaises (`@tesseract.js-data/fra`), gratuites
  (Apache 2.0). La lecture se fait **sur l'appareil** : la photo n'est envoyée ni au serveur ni à un service tiers ;
  seul le texte lu part à l'analyse, comme pour un PDF (D-26).
- **Aucun CDN** : le moteur et les données (~12 Mo) sont copiés de `node_modules` vers `public/ocr` avant `dev` et
  `build` (`scripts/copy-ocr-assets.mjs`, dossier non versionné), et ne sont téléchargés qu'au premier import d'image.
- **Formats** : JPEG, PNG, WebP, GIF, BMP, et PDF sans texte (scans, 10 pages au plus). HEIC seulement si le
  navigateur sait l'ouvrir (Safari), sinon un message demande un JPEG.
- **Qualité limitée, dite à l'écran** : sur une vraie photo de relevé, l'essai du 29/11 a retrouvé environ une note
  sur deux. Les mots sont remis en lignes par leur position (un tableau est lu colonne par colonne), l'écran signale
  que le texte vient d'une image et le rend modifiable pour le corriger. Toujours une proposition à vérifier.

### D-35 — L'import ne propose que les matières du répertoire (demandé par Stan le 29/11/2026, sans relecture de Charles)

- Remplace la règle « il aide, il ne filtre pas » de D-33 : après un essai sur une photo, l'import proposait trop de
  lignes qui ne sont pas des matières (texte mal lu, malus, pôles, compétences).
- Un nom absent de `subject-catalog.json` est **ignoré** ; l'écran dit combien de lignes l'ont été. Revers : une
  vraie matière absente du répertoire (cours propre à une école) doit être ajoutée à la main, ou ajoutée au
  répertoire (`scripts/data/subjects-curated.json`).

### D-36 — Agenda exact du design et premières fonctions (décidée par Charles le 29/11/2026, sans relecture de Stan)

- **Apparence** : Agenda refait à l'identique de l'archive (semaine, jour, mois), couleurs de D-33 ; menu et ordre de D-29 / D-31
  inchangés. Module `agenda` (à Stan) modifié sans changement de structure.
- **Nouvelle migration** `20261129100000_event_location.sql` : `calendar_events.location` (facultatif, 60 caractères), RLS
  inchangée (propriétaire), cas ajoutés à `scripts/test-rls.mjs`.
- **Calculs, conventions Revio** : créneaux libres de 45 min (8 h–21 h, 3 h de révision par jour au plus), série d'étude (≥ 10 min
  par jour). Rien n'est planifié sans appui de la personne.
- **Numéro** : deux décisions portent « D-33 » (couleurs, répertoire des matières) ; à renuméroter par Stan ou Charles.

### D-37 — Notes exact du design et fonctions simples (décidée par Charles le 29/11/2026, sans relecture de Stan)

- **Apparence** : Mes notes, Simulateur et scénarios, Répartir mon temps, Importer · ajouter refaits à l'identique de l'archive
  (web et téléphone), couleurs de D-33. Module `academic` (à Stan) modifié ; la logique de calcul des moyennes n'a pas changé.
- **Nouvelle migration** `20261129110000_subject_kind.sql` : `subjects.kind` (spécialité, tronc commun, option), facultatif,
  informatif ; RLS inchangée, cas ajoutés à `scripts/test-rls.mjs`.
- **Conventions Revio** : repères de mention 12 / 14 / 16 (bac, indicatif) ; « évolution » = moyenne actuelle − moyenne avant le
  1er du mois (notes datées) ; placement de la semaine (8 h–21 h, 3 h par jour au plus, jour de repos) ; minutes du jour = objectif
  quotidien réparti selon les priorités. Rien n'est prévu sur ce que la révision rapportera.
- **Hors de cette PR** : « Prêt à X % » et heures d'examen (avec la PR des éléments « bientôt »), bascule Trimestre / Année.

### D-38 — Mots de passe renforcés et répertoire des comptes (demandé par Stan le 29/11/2026, sans relecture de Charles)

- **Inscription** : 12 caractères minimum, une minuscule, une majuscule, un chiffre, un caractère spécial ; refus des
  mots de passe courants (password, azerty, 123456…), de l'adresse e-mail, des espaces en bordure et d'un même
  caractère répété 4 fois. Règles dans `src/modules/profile/domain/password-policy.ts`, vérifiées côté serveur (Zod)
  et affichées en direct dans le formulaire. **La connexion ne les applique pas** : les comptes existants (dont
  `demo-alice` / `demo-bob`) continuent de fonctionner.
- **À faire aussi dans Supabase** (sinon l'API Auth accepte encore 6 caractères en direct) : Authentication > Sign In
  / Providers > Email > Minimum password length = 12 et « Password requirements » = lettres minuscules, majuscules,
  chiffres et symboles. Gratuit. La protection contre les mots de passe divulgués (HaveIBeenPwned) est réservée à
  l'offre Pro : non activée.
- **Répertoire des comptes** `/admin/comptes`, réservé aux lignes de `public.app_admins` (404 pour les autres). Il
  passe par la fonction `admin_list_accounts()` (security definer) : **aucune clé secrète** n'est nécessaire. Il
  affiche e-mail, pseudo, nom, établissement, niveau, dates d'inscription et de dernière connexion, e-mail confirmé ;
  jamais les mots de passe (Supabase ne garde qu'une empreinte bcrypt), les notes, les matières ni le genre.
- **Donner l'accès** : dans le SQL Editor de Supabase,
  `insert into public.app_admins (user_id) select id from auth.users where email = '<e-mail>';`
  Personne ne peut s'ajouter depuis l'application (aucun droit d'écriture sur la table).

### D-39 — Social exact du design (décidée par Charles le 29/11/2026, sans relecture de Stan)

- **Apparence** : la page Social refaite à l'identique de l'archive (web et téléphone), couleurs de D-33. Aucune table, aucune
  migration, aucune règle de calcul modifiée : tout vient de ce qui existe (amis, séances partagées, fil, classement de la semaine).
- **Onglets** : Amis est la page ; Ma classe et Groupes affichent « Pas encore disponible » (`NotImplemented`) en attendant leurs
  fonctions (une PR chacune, avec table, RLS et tests, XP toujours côté serveur).
- **Éléments sans fond** : fiches partagées, réactions et commentaires, « Rejoindre », duel express, groupe, binôme, ligue sont
  **affichés avec des exemples** (marqués, boutons éteints) ; Stan code le fond (`docs/SOCIAL-BACKEND.md`), une PR chacun.
- **Recherche de l'en-tête** : les premières lettres d'un pseudo (3 à 24), comme « Ajouter un ami » ; pas de recherche de fiches
  tant qu'il n'y en a pas.

### D-40 — Éléments « bientôt » de l'Agenda et de Notes (décidée par Charles le 29/11/2026, sans relecture de Stan)

- Les éléments du design sans fond (ENT, binôme, +30 XP, jokers, coches, heures d'examen, « Prêt à X % », Trimestre / Année,
  « Envoyer depuis mon téléphone », 3 rythmes, « Appliquer le scénario », quiz) sont **affichés avec « Bientôt » ou « Données
  d'exemple »**, boutons éteints, comme pour Social (D-39). Aucune table, aucune migration, aucun calcul modifié.
- Ce qui est réel : la flèche de retour (Jour et Mois vers la semaine) et « Réviser N min ce soir » (ouvre Focus).
- Le fond est à coder par Stan, une PR par élément : `docs/SOON-BACKEND.md`.

### D-41 — Analyse des relevés : le répertoire aide, il ne filtre plus (demandée par Charles le 29/11/2026, sans relecture de Stan)

- Remplace D-35 (« un nom absent du répertoire est ignoré ») : un nom **inconnu mais structuré** (coefficient écrit, ligne de tableau
  dont l'en-tête donne les colonnes) est proposé avec la note « Nom absent du répertoire de Revio ». Sans coefficient ni tableau, il reste
  ignoré, comme les lignes de malus, de compétences, d'appréciation et d'UE : c'est ce qui évitait le bruit des photos.
- L'analyse ne devine plus : un en-tête (« Moy. élève · Moy. classe », « Coef. · Moyenne ») donne l'ordre des nombres ; une note entière
  n'est plus prise pour un coefficient (« Histoire 12 11,5 ») ; les codes (R1.01, SAÉ, UE), CM/TD/TP, « x3 », « C.3 », les confusions
  d'OCR (1O,5, LVI) et les CSV à virgule sont lus ; un nom et ses nombres sur des lignes séparées sont rejoints.
- Répertoire élargi (4 521 à 4 544 matières, 2 476 à 2 535 abréviations de bulletins, mode `--curated-only`, additif). Aucune règle de calcul de moyenne ne change.

### D-42 — Simulateur : matières en grille ; Scénarios : propositions en cartes (demandée par Charles le 29/11/2026, sans relecture de Stan)

- **Simulateur** : le choix de la matière devient une grille de tuiles égales (nom, moyenne, coefficient), la même sur tous les écrans, à la
  place de pastilles qui passaient à la ligne en désordre. Contrôle natif (boutons radio) : le clavier et les lecteurs d'écran le connaissent.
- **Scénarios** : des **propositions** s'affichent directement en cartes, toutes calculées avec les notes et les objectifs de la personne
  (`domain/proposals.ts`) : la note à obtenir au prochain contrôle pour atteindre l'objectif (`requiredGrade`) et les moyennes si le prochain
  contrôle donne 3 notes proches de la moyenne de la matière à travailler en premier (`projectAverage`). Les scénarios enregistrés sont des
  cartes (projection de leurs hypothèses). **Aucune prévision** : Revio ne sait pas combien de points une heure de travail fait gagner.
  Les « 3 rythmes » restent des exemples marqués « Données d'exemple ».
- Une carte « note à obtenir » ouvre le simulateur sur cette matière et cette note (`?matiere=…&note=…`). Aucune règle de calcul ne change.

### D-43 — Agenda sur téléphone, et titre des cartes de révision en affichage seulement (demandée par Charles le 29/11/2026, sans relecture de Stan)

- **Téléphone** : au-dessus du calendrier, l'ordre est le choix Jour / Semaine / Mois, puis « Planifier une révision » et « Aujourd'hui » côte à
  côte, puis les flèches (ordre obtenu par le CSS ; le HTML garde l'ordre de l'ordinateur). Vérifié à 375 px, rien ne déborde.
- **Titre « Révision {matière} »** : le mot est retiré **à l'affichage seulement** (`domain/display.ts`), pas dans le titre enregistré. Raisons :
  aucun événement existant n'est réécrit ni migré ; un titre tapé à la main est respecté ; le planning et « Placer dans mon emploi du temps »
  continuent d'enregistrer « Réviser Maths » / « Révision Maths » ; modifier ou supprimer un événement montre toujours son vrai titre. Le préfixe
  (« Révision », « Réviser », avec « de », « d' », « du ») ne part que si ce qui suit est **exactement le nom de la matière liée** à l'événement ; jamais
  dans « Révision du chapitre 3 », ni pour un « Révision » seul. La carte est déjà violet profond et annoncée « Révision » aux lecteurs d'écran.
- Si les fondateurs préfèrent changer le titre enregistré, c'est un changement à part (`plan-actions.ts`, `planning/domain/generate.ts`, les créneaux libres).

### D-44 — Réviser : les matières en petits carrés (demandée par Charles le 29/11/2026, sans relecture de Stan)

- Le choix de la matière d'une séance Focus n'est plus une liste déroulante mais une grille de **petits carrés de 80 px** (nom en Space Grotesk, comme les
  cartes du site ; point de la couleur de la matière), alignés à gauche : toutes les matières se voient d'un coup d'œil. « Aucune matière » est le premier
  carré, choisi par défaut ; la matière reste facultative.
- Contrôle natif (boutons radio dans des étiquettes) : le formulaire envoie toujours `subjectId`, le clavier et les lecteurs d'écran le connaissent. Le nom est
  toujours écrit (jamais la couleur seule) et reste complet dans l'infobulle quand il est coupé. Les durées reprennent le même style.
- Aucune règle de la séance ni de l'XP ne change.

### D-45 — Agenda : sur téléphone, toute la semaine tient dans l'écran (demandée par Charles le 29/11/2026, sans relecture de Stan)

- Modèle repris : le **point de vue** d'un emploi du temps d'application mobile (vue d'ensemble de la semaine, sans défiler sur le côté), pas son dessin. Le design Revio reste.
- Sous 640 px, la grille de la semaine est **7 colonnes égales** (`minmax(0, 1fr)`) à côté d'une colonne des heures étroite (« 8h »). Plus de largeur minimale
  ni de région qui défile : rien ne dépasse à 375 px. Les cartes y montrent **le titre seulement** (9 px, coupé par mots, pas de césure forcée au milieu d'un nom
  hors besoin) ; l'heure et le lieu restent sur la vue Jour et dans la fenêtre de modification. Les créneaux libres n'y montrent qu'un « + ».
- La grille passe **en tête de page** sur téléphone (CSS `order`, le HTML garde l'ordre de l'ordinateur) ; la légende, les cartes de résumé et « bientôt » suivent.
- Compromis assumé : à 9 px et 7 colonnes, un chevauchement de trois cours dans un même jour donne des cartes très étroites (le titre se coupe) ; le détail reste un appui plus loin.
  Au-dessus de 640 px, rien ne change.

### D-46 — Fond de la page Social (demandé par Charles, schéma décidé par Stan le 29/11/2026)

Un élément par PR, d'après `docs/SOCIAL-BACKEND.md`. Toutes les règles chiffrées sont des conventions Revio.

- **Réactions et commentaires** : bravo, éclair, cœur ; commentaires ouverts **avec** signalement, blocage, suppression, liens
  refusés et limite de 20 par 10 minutes. Masqué pour tous après 2 signalements. Aucune alerte automatique : relecture à la
  main dans Supabase. La flamme de la maquette correspond au bravo déjà en place.
- **Rejoindre** : séance personnelle liée, pas de salon ; réglage « Accepter qu'on me rejoigne » activé par défaut ; si l'ami
  arrête, la séance rejointe continue ; aucune XP nouvelle.
- **Groupes** : entrée sur invitation d'un ami acceptée ; 8 personnes et 5 groupes au plus ; la barre ne compte que les
  séances publiées dans le fil.
- **Binôme** : un seul à la fois, accepté par les deux ; la série révèle les jours validés de l'autre (séances privées
  comprises), annoncé avant d'accepter ; rendez-vous sans rappel.
- **Fiches partagées** : saisies à la main, non modifiables, partagées aux amis ; +40 XP à un ami (5 cartes au moins, 3 s par
  carte, une fois par fiche, 3 par jour). La lecture réelle des cartes n'est pas vérifiable.
- **Duel express** : QCM de 5 questions tirées d'une fiche lisible par les deux, 48 h, score calculé par la base, sans XP.
- **Ligue** : classement de la semaine entre amis ; palier d'après les XP de la semaine précédente (Argent 300, Or 1 000) ;
  la carte remplace « Classement de la semaine » à côté du fil.

### D-47 — Agenda sur téléphone : la semaine se zoome (variante C du prototype) (demandée par Charles le 29/11/2026, sans relecture de Stan)

- Choix de Charles après le prototype (PR « Prototype: agenda week on a phone », `docs/AGENDA-WEEK-PROTOTYPE.md`) : **variante C**. Elle remplace en partie **D-45** : la vue d'ensemble reste (zoom minimal = toute la semaine
  dans l'écran), mais les 7 colonnes égales ne sont plus la seule vue.
- **Moins de 640 px** : `WeekGridPhone` (client). Zoom de 0 à 100 % : largeur des colonnes (de « tout dans l'écran » à ~200 px), hauteur de l'heure (52 → 84 px), texte (10,5 → 14 px). Deux doigts, ctrl + molette,
  boutons − / +, curseur « Niveau de zoom », touches + et − (le geste n'est jamais la seule façon). Glisser = défilement natif de la région (focusable).
- **Jours** : « Lun–Ven » / « Semaine entière » (défaut), retenu dans le `localStorage` de l'appareil (repli à 7 jours si refusé). Le week-end est une bande plus étroite et teintée, à part ; « Lun–Ven » le masque et dit combien
  d'éléments sont masqués. Le zoom lui-même n'est pas retenu (retour à la vue d'ensemble à chaque visite).
- **Cartes** aux coins presque droits (3 px) : le début et la fin se lisent sur la hauteur. Plus de lettre coupée : retour à la ligne par mots, la carte grandit plutôt que de couper, une colonne s'élargit avec le zoom pour le jour
  qui a des chevauchements, et des cours qui se chevauchent et ne tiennent pas (voie < 40 px) forment un bloc « N cours » (lien vers le jour) jusqu'à ce que le zoom les sépare. Césure automatique seulement en dernier recours.
- **Dès 640 px** : la grille du design, inchangée (`WeekGridDesktop`). Les deux grilles ne sont jamais dans la page en même temps (choix par `matchMedia`, un cadre vide côté serveur).
- Mêmes données, mêmes liens, mêmes créneaux libres (« + » ; texte quand la colonne est assez large), trait « maintenant », journée (contrôles), conflits. Aucune règle de calcul ne change.

### D-48 — Agenda : la même grille de la semaine sur ordinateur (demandée par Charles le 30/11/2026, sans relecture de Stan)

- Charles : « applique la même chose que sur application » : la grille zoomable de **D-47** n'est plus réservée au téléphone, elle sert **à toutes les largeurs**. L'ancienne grille du design (`WeekGridDesktop`, coins organiques, une
  colonne par jour de même largeur) et l'aiguillage `matchMedia` de D-47 sont **supprimés** : il n'y a plus qu'une grille (`week-grid.tsx`).
- **Écart assumé avec le design D-33** sur cet écran seulement : les cartes de la semaine ont maintenant les coins presque droits partout (début et fin lisibles sur la hauteur), comme sur téléphone. Les autres vues (Jour, Mois) et le reste
  du site gardent les formes organiques. Si les fondateurs préfèrent l'ancien dessin sur ordinateur, c'est un retour à part (l'ancien fichier est dans l'historique git, PR « Add zoom and a Mon-Fri choice to the agenda week on a phone »).
- À partir de 640 px de largeur de grille : texte de 12,5 → 16 px, heure de 60 → 96 px (1 px par minute au zoom minimal, comme avant), colonnes jusqu'à 1,8 fois leur largeur d'ajustement. Au zoom minimal la semaine tient dans la largeur ; « Lun–Ven »
  donne cinq colonnes plus larges.
- Le serveur ne connaît pas la largeur : la grille reste **invisible jusqu'à sa mesure** (au lieu de l'ancien cadre vide), donc aucune mise en page erronée n'est vue.
- Mêmes données, liens, créneaux libres, trait « maintenant », rangée « journée », conflits. Aucune règle de calcul ne change.

### D-49 — L'import ne propose que les matières du répertoire, même mal lues (décidée par Stan le 30/11/2026, remplace D-41)

- Après un essai sur une vraie photo de relevé, D-41 proposait 40 lignes dont presque aucune n'était une matière : une
  ligne d'en-tête lue par l'OCR rendait « structurée » chaque ligne de bruit. Stan revient à D-35 : **un nom absent du
  répertoire n'est jamais proposé**, avec ou sans coefficient ; l'écran dit combien de lignes ont été ignorées.
- Pour ne pas perdre les vraies matières mal lues, un nom à une ou deux lettres près d'une matière du répertoire est
  reconnu (seuils et exemples : `docs/SUBJECTS.md`), et un chiffre au milieu d'un mot (« Phi1osophie ») est corrigé.
- Pas d'IA payante pour lire les images (choix de Stan le 30/11/2026) : la lecture reste tesseract.js dans le navigateur
  (D-34), donc des notes peuvent encore manquer ou être fausses sur une photo difficile.

### D-50 — Notes sur ordinateur : on étale la page (demandée par Charles le 30/11/2026, module de Stan, sans sa relecture)

- Sur ordinateur (1024 px et plus) la page « Mes notes » n'est plus en longueur et compacte : « Matières et notes » devient une grille de **grosses cartes côte à côte** (deux par ligne, trois à partir de 1536 px) au lieu d'un tableau de lignes fines ;
  « **À réviser en priorité** » passe **juste en dessous**, pleine largeur, en cartes (jusqu'à quatre par ligne), puis les examens. Mêmes chiffres qu'avant (dernières notes, coefficient, barre vers l'objectif, moyenne, « à travailler » cerclé magenta),
  les cartes mènent toujours à la matière ; la barre dit en plus « il manque X » quand la moyenne est sous l'objectif.
- **Mobile inchangé** (un onglet par écran, `NotesHub`) ; le tableau (`SubjectsTable`) reste pour le mobile et pour les matières archivées. La page `/notes/priorites` garde sa colonne (le mode `spread` de `Priorities` n'est demandé que par `/notes`).
- Aucune règle de calcul ne change ; aucune donnée, aucune migration.
- **Formes** : les cartes gardent l'ADN organique du site (rayons irréguliers de `organic-radius.ts`). Précision de Charles (30/11/2026) pour **toute la suite de la série** : pas de coins presque droits comme dans la grille de l'Agenda (D-47, qui reste telle quelle) ;
  formes irrégulières, arrondies, ou carrés aux angles ronds.

### D-51 — « Ajouter un examen » sans rien taper (demandée par Charles le 30/11/2026, module de Stan, sans sa relecture)

- Le formulaire (titre à taper, champ date) est remplacé par `ExamAdder` : **pastilles de type** (DS, Contrôle, Oral, Partiel, Bac blanc, Examen), **pastilles de matière** (ou « Aucune », facultatif, avec la couleur de la matière) et un
  **petit calendrier** (semaines du lundi au dimanche, à partir de la semaine en cours, « Voir plus tard » ajoute quatre semaines, jusqu'à un an) avec des jours tout prêts (demain, dans 3 jours, dans 1 semaine, dans 2 semaines).
  Une carte en dégradé montre ce qui sera enregistré (« Oral d'Anglais · lundi 7 décembre · dans 7 jours ») ; « Ajouter l'examen » reste éteint tant que le type et le jour manquent.
- **Titre** : construit, jamais tapé (`examTitle`, avec l'élision : « DS de Maths », « Oral d'Anglais »). Un titre libre (« Partiel de maths 2 ») n'est donc plus possible depuis cette page : à reprendre si les fondateurs y tiennent. Les examens existants ne changent pas.
- Même action serveur `addExam` (validation Zod, propriétaire seulement) : aucune règle ni migration ne change. Boutons radio natifs : flèches, Espace, lecteurs d'écran ; cibles de 44 px ; jours passés grisés et non choisissables (la date saisie à la main n'existe plus).
- Formes organiques (rayons de `organic-radius.ts`), couleurs lilas / rose / Violet profond. Le champ « Examens » de l'Agenda (« Ajouter à l'agenda », déjà sans saisie) n'est pas touché.

### D-52 — « Inviter un ami » : un seul bouton (demandée par Charles le 30/11/2026, module Social, sans relecture de Stan)

- La section d'invitation (titre, paragraphe, QR code, lien écrit, sept boutons) est remplacée par **un seul bouton « Inviter un ami »**. Il appelle `navigator.share` quand le navigateur le permet (la feuille du système liste Snapchat,
  Instagram, Messages… ce qui est installé). Sinon, **et seulement après le clic**, une fenêtre (`Dialog`, Échap pour fermer) montre le QR code, le lien et les choix : WhatsApp, SMS, Snapchat (liens publics), Instagram et Messenger (pas de lien web :
  le lien est copié avec une note), « Copier le lien ». Si le système refuse la feuille de partage (autre erreur qu'une annulation), la fenêtre prend le relais ; si la personne annule, rien ne s'ouvre.
- **Aucune dépense, aucune clé, aucun service tiers** : mêmes liens publics qu'avant. Aucun faux partage : un bouton ne fait que ce qu'il dit (partager, ouvrir un lien public, ou copier). Le lien ne contient toujours que le pseudo ; la page `/invite/<pseudo>` et l'envoi automatique de la demande d'ami ne changent pas.
- Limite : sans `navigator.share` (la plupart des ordinateurs), il faut un clic de plus pour voir les choix, voulu.

### D-53 — Agenda : « Saisie détaillée » et « Modifier » sans rien taper (thèmes D et E, demandés par Charles le 30/11/2026, module de Stan, sans sa relecture)

- « Saisie détaillée » (créer) et « Modifier » (une séance de la vue Jour) sont **le même composant** (`EventForm`) : les thèmes D et E tiennent donc dans **une seule PR**, pour ne pas écrire deux fois le même fichier dans deux PR indépendantes.
- **Heures** : deux **curseurs** (début, fin) par quarts d'heure, comme le curseur de l'estimation de note : lecture géante (« 18 h → 19 h · 1 h »), ruban de la journée avec la plage choisie, « Toute la journée ». Champs `range` natifs : flèches (+/- 15 min), Page précédente/suivante, valeur annoncée (« 14 h 30 »),
  44 px de haut. La **fin reste toujours après le début** (la déplacer avant le début tire le début avec elle) : plus d'erreur « la fin doit être après le début » possible depuis ce formulaire. Jamais après minuit (la fin « 24 h » s'enregistre « 23:59 »).
- **Jour** : jours tout prêts (aujourd'hui, demain, après-demain, ce week-end) et **petit calendrier** (semaines du lundi au dimanche, « Voir plus tard » ajoute quatre semaines) qui s'ouvre sur la semaine de la date de l'événement (un événement passé reste modifiable). **Fin d'une série** : 4 semaines, 3 mois, 6 mois, 1 an (366 jours au plus, comme le serveur)
  ou « Choisir un autre jour ».
- **Type** en grosses cartes (Révision Violet profond, Cours lilas, Indisponible hachuré, Autre contour), **matière** et **répétition** en pastilles ; carte récapitulative en dégradé avec « Ajouter à l'agenda » / « Enregistrer ».
- Reste à taper, **facultatif** : le nom (Revio propose « Révision Maths », un événement existant garde le sien) et le lieu. Mêmes actions serveur `addEvent` / `updateEvent` (validation Zod, propriétaire seulement) : aucune règle, aucune donnée, aucune migration ne change.
- Formes organiques (rayons de `organic-radius.ts`), couleurs lilas / rose / Violet profond (consigne de Charles du 30/11 : pas de coins presque droits hors de la grille de la semaine).

### D-54 — Social : fiches, duels, classement et profil d'ami plus vivants (thème F, demandé par Charles le 30/11/2026, module de Charles et Stan)

- **Nouvelle fiche** : bandeau en dégradé avec une **jauge** « cartes pour que tes amis gagnent de l'XP » (une carte compte quand la question et la réponse sont écrites ; le seuil est `SHEET_XP_MIN_CARDS`), cartes colorées (lilas, rose, contour) avec un numéro en blob, pastilles d'**idées de matières** génériques (« Maths », « Français »…, jamais lues dans les matières privées de la personne), gros « Ajouter une carte » en pointillé.
- **Duel** : la carte devient une **arène** : les deux combattants glissent l'un vers l'autre, un « VS » (épées croisées) apparaît en rebondissant, des étincelles clignotent, le vainqueur porte une couronne et rebondit, le perdant est un peu plus petit. Tout est en CSS (`globals.css`, bloc `duel-*`) et **seulement** sous `prefers-reduced-motion: no-preference` et hors réglage « Réduire les animations » : sinon l'arène est fixe (tous les éléments sont là). Les scores restent lus (« Toi : 4/5 »).
- **Classement** : podium aux marches colorées (dégradé, Violet profond, lilas), grands avatars, couronne ; suite du classement en cartes organiques avec une barre d'XP relative au premier ; carte « Ta position » en Violet profond avec l'écart à combler sur fond lime.
- **Profil d'ami** : bandeau en dégradé avec un grand avatar, tuiles colorées pour niveau, XP, série, temps révisé et amis, barre de progression vers le niveau suivant, séances partagées en cartes. Rien de nouveau n'est montré : jamais de note, de moyenne ni de matière. Aujourd'hui seul le profil d'exemple est atteignable (les vrais amis n'ont pas encore de lien vers leur profil : voir `getSocialProfile`, hors de cette PR).
- Aucune donnée, aucune règle d'XP, aucune migration. Formes organiques, couleurs lilas / rose / Violet profond / lime, contrastes vérifiés clair et sombre.

### D-55 — Social : la page en petites sections (thème G, demandé par Charles le 30/11/2026, mobile et ordinateur)

- La colonne unique et serrée devient quelques **petites sections**, chacune sa carte organique colorée avec une icône en blob, un titre et de l'air autour (espacement de 32 px entre blocs, `SocialSection`) : **Fil d'activité** (contour), **Demandes reçues** (rose), **Mes amis** (lilas), **Ajouter un ami** (lavande). Mêmes titres, mêmes identifiants (`feed-title`, `received-title`, `friends-title`, `add-title`, `#ajouter-ami`) : les régions gardent leur nom.
- **Le fil montre trois séances**, les autres sont derrière « Voir N autres séances » (un seul geste, 44 px) : moins d'informations d'un coup. Rien n'est supprimé.
- Même traitement sur téléphone et sur ordinateur (la colonne de droite, ligue / groupe / binôme / liens, garde ses cartes).
- Aucune donnée, aucune règle, aucune migration. Formes organiques, contrastes vérifiés clair et sombre.
- Non fait : une barre de raccourcis (« Fil · Amis · Ajouter ») pour sauter d'une section à l'autre sur téléphone : le texte des puces entrait en conflit avec des tests existants et la page est maintenant courte ; à reprendre si elle devient trop longue.

### D-56 — Accueil : niveau, série, séances et amis en petits carrés qui défilent (demandée par Charles le 30/11/2026)

- Charles garde l'interface actuelle de l'Accueil ; seules les quatre cartes **niveau/XP, série, séances, amis** deviennent de **petits carrés** (160 px, 176 px dès 640 px) dans une bande horizontale, au format « Focus d'abord » du prototype. C'est un changement de
  forme : mêmes chiffres, mêmes liens (`/profil#niveaux`, `/profil`, `/profil/statistiques`, `/social`), mêmes textes, mêmes couleurs de la charte (lime, rose, lilas, Violet profond), formes organiques.
- La bande **défile toute seule, lentement** (22 px par seconde), **sans jamais s'arrêter**, **et boucle** (`AutoStrip` : l'ensemble de carrés est répété, le premier est le vrai ; les autres sont des copies cachées des technologies d'assistance et hors de l'ordre de tabulation, mais cliquables).
  On peut la prendre à la main : **doigt** (défilement natif du téléphone, avec son élan), **souris** (glisser, puis lâcher avec un élan qui ralentit, vitesse plafonnée à 3 000 px/s ; un simple clic ouvre toujours la carte, un glisser ne l'ouvre pas), **molette ou pavé tactile** (sens horizontal),
  **clavier** (flèches quand la bande a le focus). Le défilement ne cède la place qu'à la main **tant que la main est dessus** (doigt posé, glisser, élan) et reprend aussitôt : **pas de pause au survol, au focus ni après un geste, pas de bouton « pause »** (choix de Charles).
- **Mouvement réduit** : avec `prefers-reduced-motion` ou le réglage « Réduire les animations », la bande **ne bouge jamais seule** (elle reste défilable à la main). C'est la seule porte de sortie : sans bouton pause, l'exigence WCAG 2.2.2 (pouvoir arrêter un mouvement de plus de 5 s) n'est couverte que par ce réglage. Région focusable nommée « Tes chiffres : niveau, série, séances et amis ».
- Les calculs (nombre de copies, retour dans le deuxième ensemble, dérive, élan) sont purs et testés (`auto-strip-math.ts`). `LinkCard` : le lien recouvrant prend maintenant le rayon de son parent (`rounded-[inherit]`), sans effet sur les autres usages.
- Le prototype d'Accueil (PR « Prototype: new home ») est remplacé par ce choix.

### D-57 — Accueil : la bande de carrés plus rapide, avec l'élan du doigt (précise D-56, demandée par Charles le 30/11/2026)

- **Plus rapide et plus fluide** : 44 px par seconde (22 avant). La position est suivie **en décimales** (le navigateur n'en donne qu'un arrondi) et écrite à chaque image : l'écran affiche les fractions de pixel, au lieu de sauts d'un pixel.
- **L'élan du doigt est écrit ici** : doigt, stylet et souris prennent la bande de la même façon (`touch-action: pan-y` laisse le défilement vertical de la page au navigateur ; un simple appui ouvre toujours la carte, un glisser ne l'ouvre pas) et la lâchent avec le même **élan qui glisse puis ralentit** (la vitesse diminue de moitié toutes les 0,32 s, plafonnée à 3 000 px/s, arrêt sous 12 px/s) avant que la dérive reprenne. Le défilement natif du téléphone ne convenait pas : la boucle remet la position dans le deuxième ensemble de carrés, ce qui coupe l'élan natif du navigateur.
- Inchangé : défilement continu sans bouton pause ni attente, molette et pavé tactile en horizontal, clavier, mouvement réduit (la bande ne bouge jamais seule).

### D-58 — Focus : le design en cinq écrans (lancement et bilan réels, trois aperçus) (demandé par Charles le 30/11/2026)

- **Lancement d'une séance** (`StartSessionForm`, réel) : « Qu'est-ce que tu révises ? » avec le trait ondulé, une carte lilas pour la matière (la matière du prochain contrôle est **suggérée**, avec « Choisir » ; sinon les petits carrés de D-44, inchangés, 80 px), la durée en grosses pastilles (25 min, 45 min, 1 h, 1 h 30, **chrono libre**), « Avec qui ? »
  (**Seul·e** est réel ; « Avec un ami » et « En salle » sont éteints avec **Bientôt** et un lien « Voir à quoi ça ressemblera »), la case « Partager avec mes amis » (inchangée), puis le gros bouton en dégradé « Lancer 45 min » / « Lancer le chrono libre ».
  Les éléments **sans fond** (objectifs de la session, « Ne pas déranger », son d'ambiance) sont écrits éteints avec **Bientôt**, jamais en faux boutons. La durée par défaut reste « chrono libre » (le design montre 45 min : changer ce défaut modifie le comportement, à décider).
- **Bilan** (`SessionSummary`, réel) : un blob en dégradé « Bien joué ! » avec la durée, la matière et « +N XP » en lime, des tuiles colorées (durée, série, objectif du jour, niveau et barre de progression). Tous les chiffres viennent du résultat officiel de la base (`finishSession`) : **rien n'est calculé ni accordé ici** (l'XP n'est jamais écrite par le client).
  « Cartes revues, objectifs atteints et courbe de concentration » sont **Bientôt** (Revio ne les mesure pas) ; « Pause 5 min » / « Encore 25 min » ne sont pas repris (aucune fonction).
- **Trois aperçus** (maquettes, `MockBadge`, derrière la connexion, boutons éteints) : `/apercu/focus` (**focus à deux**), `/apercu/focus-salle` (**salle de groupe**), `/apercu/focus-ambiance` (**ambiance sonore**) ; ajoutés à l'index `/apercu`. Personnes, minuteurs, « +30 XP » et sons sont **inventés** (« exemple »).
- **Le backend de ce qui est en aperçu reste à faire** (salles, séance à deux, sons, objectifs, mesures du bilan) : à confier à Stan comme les autres éléments « bientôt » (voir `docs/SOON-BACKEND.md`).
- Aucune règle d'XP, aucune migration. Formes organiques, couleurs de la charte, contrastes vérifiés clair et sombre.

### D-59 — Heures d'examen (issue #102, décidée par Stan le 30/11/2026)

- `exams.start_time` et `exams.end_time`, facultatives, avec la règle de l'agenda : les deux ou aucune, la fin après le début (contraintes en base et Zod). Aucune nouvelle policy : celle de `exams` (propriétaire seulement) couvre les colonnes.
- Formulaire « Ajouter un examen » (D-51) : une étape facultative « À quelle heure ? », avec les curseurs de l'agenda (D-53) et « Heure pas encore connue » coché par défaut. L'ajout rapide de l'Agenda ne demande toujours pas d'heure.
- Les heures s'affichent sur les cartes d'examen (Notes et Agenda). Un examen avec des heures se place à son horaire dans l'agenda : les créneaux libres et le planning l'évitent, et il compte dans les conflits comme un autre événement.
- Un examen existant ne se modifie pas (comme avant) : pour ajouter ses heures, le supprimer et le recréer.

### D-60 — « Prêt à X % » : du temps, pas un niveau (issue #102, décidée par Stan le 30/11/2026)

- **Convention Revio** : minutes créditées des séances Focus terminées par la personne dans la matière de l'examen **depuis l'ajout de l'examen**, sur les minutes conseillées pour la même période ; arrondi à l'entier inférieur, 100 % au plus.
- **Conseillé** = part hebdomadaire de la matière (répartition « Selon mes priorités » de « Répartir mon temps », sur objectif quotidien × 7) × nombre de jours du jour d'ajout au jour de l'examen (les deux comptés) / 7.
- Pas de pourcentage sans matière ou sans temps conseillé (coefficient nul, part arrondie à zéro) : « Prêt à — (pas de temps conseillé) ».
- L'écran montre les deux durées et dit que ce n'est pas une mesure du niveau. Le temps conseillé suit les notes et les priorités du moment : le pourcentage peut bouger sans nouvelle séance.
- Limites : deux examens d'une même matière comptent les mêmes séances ; une séance sans matière ne compte pas ; si la lecture des séances échoue, aucun pourcentage n'est affiché.
- Calcul côté serveur (`examReadiness`), sur les seules séances de la personne (filtre `user_id` : la RLS laisse aussi lire les séances partagées par les amis). Aucune migration, rien n'est enregistré.

### D-61 — « Valider mes cours » (issue #102, décidée par Stan le 30/11/2026)

- Table privée `event_checks` (une ligne par occurrence validée). Propriétaire seulement ; pas de mise à jour ; le client n'écrit ni le propriétaire ni l'heure de la coche. La base refuse un événement d'une autre personne, un jour qui n'est pas une occurrence, un jour à venir et tout ce qui n'est ni un cours ni une révision. L'heure de début d'un créneau du jour est vérifiée par l'action serveur.
- **Toujours un geste de la personne**, jamais déduit (une séance Focus ne coche rien) : possible dès le début du créneau (journée entière : le jour même). On peut décocher.
- **Aucune XP** : « +30 XP chacun » reste « Bientôt ».
- Vue Jour : bouton « Valider » / « Validé » et pastille lime sur la ligne du temps ; vue Semaine : coche lime sur la carte (pas sur les bandeaux « toute la journée » ni sur les blocs « N cours »). Le bouton « Bientôt » « Valider mes cours » devient un lien vers le jour courant.
- Modifier une série ne déplace pas les coches : une coche dont le jour n'est plus une occurrence n'est plus affichée. Supprimer l'événement supprime ses coches. Les coches sont dans l'export des données.

### D-62 — Mot de passe oublié (réinitialisation par e-mail)

- Parcours : `/mot-de-passe-oublie` (demande) → e-mail Supabase → `/auth/recuperation` (échange du code PKCE) → `/nouveau-mot-de-passe` (même politique que l'inscription, saisie deux fois) → déconnexion de tous les appareils → `/connexion`.
- **Réponse identique** que le compte existe ou non, et même si Supabase refuse l'envoi (erreur journalisée sans l'adresse). Une seconde demande pour la même adresse dans la minute n'est pas envoyée : un refus de Supabase aurait effacé le secret nécessaire au premier lien.
- Les deux destinations de la route de retour sont fixes : rien dans l'URL ne choisit où aller. L'écran du nouveau mot de passe n'est ouvert que par un lien de réinitialisation (cookie `httpOnly` de 15 minutes lié à l'utilisateur) ; une session ordinaire ne peut pas changer son mot de passe sans l'ancien depuis cet écran.
- **Désactivé par défaut** (`PASSWORD_RESET_ENABLED`) tant qu'un SMTP personnalisé n'est pas branché : l'envoi intégré de Supabase ne livre qu'aux membres de l'équipe. Aucune dépense engagée par ce changement ; le choix du fournisseur et du domaine reste aux fondateurs.
- Limite connue : le lien ne fonctionne que dans le navigateur qui l'a demandé (PKCE). Aucune migration, aucune table.

### D-63 — Simplifier Revio pour des ados de 13 à 19 ans : quatre cibles de navigation, une chose par écran (demandée par Charles, à valider par les deux fondateurs)

- **Navigation (option A)** : Accueil · Notes · **Réviser** (bouton central) · Social, soit quatre cibles sur téléphone comme sur la barre latérale. **Agenda sort de la barre** mais reste accessible : carte « Voir mon agenda » de l'Accueil, lien « Planifier mes révisions » de Réviser, bloc Agenda des Notes. L'adresse `/agenda` ne change pas. Profil reste ouvert depuis l'avatar.
- **Règles de lecture** : une chose importante par écran avec un bouton principal ; au plus trois blocs ou trois choix visibles à la fois (le reste est plié ou à un geste) ; les chiffres deviennent des images (jauge, barre, flamme, niveau) ; textes courts, tutoiement, boutons verbes.
- **Accueil** : « Ta prochaine action » (module `academic`, Stan) remplace la grille de chiffres. Règles pures dans `src/modules/academic/domain/next-action.ts` (testées) : première matière à ajouter, sinon examen dans 0 à 3 jours (séance Focus de 20 min, 30 min s'il est demain ou aujourd'hui), sinon série à valider (10 min), sinon lancer un focus. Les quatre petits carrés qui défilent restent. La moyenne reste une **convention Revio**, jamais présentée comme officielle.
- **Réviser** : un seul flux (matière, durée préchoisie 45 min, bouton « Lancer ») ; séances récentes et options pliées.
- **Notes** : « Quelle note viser ? » est le bouton principal ; trois tuiles sur téléphone ; quatre matières et trois priorités à la fois, le reste est plié ; l'objectif de moyenne est plié.
- **Social** : « Inviter un ami » en haut ; notifications, duels et classement visibles ; groupes, binôme, fiches et exemple de profil dans le pli « Plus ». **Ma classe** n'est plus un onglet tant qu'elle est « Bientôt » (`/social?onglet=classe` répond toujours).
- **Profil** : niveau et série d'abord, puis une liste de lignes qui s'ouvrent (compte, informations, apparence, langue et réglages, rappels, données, tous les niveaux). `/profil#<id>` ouvre la bonne ligne. Les tuiles de chiffres (doublon de la page statistiques) disparaissent du Profil.
- **Agenda sur téléphone** : les lignes « Bientôt » (exemples, rien d'enregistré) sont masquées sur petit écran.
- Rien n'est supprimé côté serveur : aucune route, aucune table, aucune migration. Seules des entrées de menu et des blocs d'écran sont retirés, pliés ou déplacés.
- Limite connue : l'Agenda n'ouvre pas encore par défaut sur « Aujourd'hui » sur téléphone (la vue par défaut ne dépend pas de la taille d'écran).

### D-64 — Déroulants organiques : peu d'éléments visibles, le reste à un geste (demandé par Charles)

- **Composant partagé** `src/components/revio/organic-dropdown.tsx` (`OrganicDropdown`) : un vrai bouton aux coins irréguliers (`chipRadius`), `aria-expanded`, `aria-controls`, 44 px au moins, clavier (Entrée, Espace). Hauteur animée (`grid-template-rows` 0fr → 1fr) ; fermé, le contenu est `visibility: hidden` (rien n'y reçoit le focus). `prefers-reduced-motion` et `html[data-motion="reduce"]` coupent l'animation. Changement minimal d'un dossier partagé : un seul fichier ajouté, aucun fichier existant de `src/components` ni `src/lib` modifié.
- **Notes** (module `academic`, Stan) : 3 matières avec leur moyenne et leurs 3 dernières notes ; « Toutes mes matières (N) » pour les autres ; dans une matière, « Voir toutes les notes (N) » quand elle a plus de 3 notes. **Aucun déroulant** à 3 matières ou moins, ni à 3 notes ou moins. Aucune nouvelle lecture : les notes étaient déjà chargées avec les matières (`loadNotesOverview`). Les notes et matières restent privées ; la moyenne reste une **convention Revio**.
- **Focus** : 3 matières en petits carrés, « Toutes mes matières (N) » avec un champ de recherche (casse et accents ignorés, logique pure dans `src/modules/focus/domain/subject-search.ts`, testée). Aucun résultat : message gentil. La matière choisie reste visible et sélectionnée. Pendant une recherche, les carrés s'effacent (inertes) pour qu'aucune matière ne soit proposée deux fois. Les matières restent des radios natifs.
- Aucune table, aucune migration, aucune route.

### D-65 — « Mon village » : l'XP est la monnaie (demandée par Charles, validée avec lui ; à relire par Stan)

- **L'XP dépensable est un solde calculé** : XP gagnée au total (`sum(xp_transactions.amount)`) moins la somme des prix des achats (`village_purchases.cost`). Rien n'est stocké en double.
- **Le journal d'XP n'est jamais débité** : le niveau, les trophées et la ligue hebdomadaire lisent tous l'XP gagnée, donc acheter ne fait pas baisser le niveau ni les places. Le niveau reste un compteur « XP gagnée » qui ne baisse jamais.
- **Écriture côté base uniquement** : `village_buy` (SQL `security definer`) décide le prix (le client ne le choisit pas), vérifie le solde et écrit l'achat, de façon atomique (verrou consultatif par personne), avec une clé d'idempotence `purchase:<uuid>`. Pas de solde négatif, pas de double dépense.
- **Prix de départ** (convention Revio, modifiable) : cabane 90 XP (≈ une séance de 45 min avec l'objectif du jour : 95 XP), atelier 150, bibliothèque 250, fontaine 400. Phase 1 : un exemplaire de chaque.
- **Séance abandonnée** : l'XP d'une séance n'est créditée qu'à sa fin réussie ; abandonner (`cancel_study_session`) ne crédite rien et ne retire rien du solde, des achats ou du village. La règle « Terminer avant le temps prévu ne crédite plus » et l'écran de confirmation viennent dans une PR Focus séparée.
- **Données** : seuls le bâtiment, son prix et la date sont stockés, privés (propriétaire seulement), inclus dans l'export et supprimés avec le compte.
- **Choix validés** : rendu 2D isométrique en SVG (pas de 3D) ; blocage du téléphone par un mode « focus engagé » dans l'appli avec un guide « Ne pas déranger » (aucune appli native, aucune dépense) ; avatar par une bibliothèque, en phase 2, licence à vérifier avant adoption. Le module `village` est de la responsabilité de Charles.

### D-66 — « Arrêter » a un prix : une séance planifiée ne rapporte de l'XP que si elle va au bout (demandée par Charles, validée à l'étape 0 de « Mon village »)

- **Règle** : une séance **planifiée** (compte à rebours) arrêtée avant son terme est **abandonnée** : aucune XP pour elle, et **rien n'est jamais retiré** de l'XP déjà gagnée, des achats ni du village. Une séance en **chrono libre** n'a pas de durée prévue : « Terminer » crédite comme avant.
- **Grâce** : la dernière minute avant le temps prévu compte comme la fin (minuteur en retard, appui un peu tôt). Les 5 premières minutes ne rapportaient déjà rien (D-14) : arrêter plus tôt ne coûte rien.
- **Côté base, avec l'horloge du serveur** (D-14, D-17) : `finish_study_session` applique la règle, puis appelle le moteur d'XP inchangé, renommé `_finish_study_session_credit` et fermé aux clients (sinon on le rappellerait pour la contourner). Le client ne fait qu'afficher la règle (`focus/domain/stakes.ts`, un test garde la même grâce que le SQL).
- **Écran** : « XP en jeu » pendant une séance planifiée avant son terme ; le bouton devient « Arrêter » et demande confirmation : « Tu perds l'XP de cette séance, pas le reste. », avec « Continuer » en premier et déjà actif. Après le terme, « Terminer » revient, et « Abandonner » reste possible (même question). Plus de `window.confirm`.
- **Imprévu** : la pause existe déjà. Une limite de pause de 10 minutes n'est **pas** faite ici (à décider après usage).
- **Tests existants** : les parcours qui avancent l'horloge du faux serveur choisissent « Chrono libre » (ou rechargent l'écran après avoir avancé), parce que le faux serveur ne déplace pas l'écran.
- **Migration** : `20261203110000_stop_early_session.sql`, à appliquer à la vraie base. Sans elle, l'écran affiche la règle mais la base créditerait encore une séance arrêtée trop tôt.

### D-67 — Les bâtiments rapportent un bonus d'XP (demandé par Charles, validé avec lui ; à relire par Stan : la ligue est touchée)

- **Règle** : chaque bâtiment construit ajoute un pourcentage à l'**XP de durée** de chaque séance **terminée** : cabane +3 %, atelier +5 %, bibliothèque +7 %, fontaine +10 %, soit **+25 % au maximum** (plafond ; tout construit = 25). Plus un bâtiment coûte cher, plus il rapporte. Arrondi à l'XP entier le plus proche (0,5 vers le haut) : une très courte séance avec un petit bonus peut arrondir à 0 (aucune ligne à zéro n'est écrite).
- **Seulement sur une séance terminée** : aucune production pendant l'absence, rien pour une séance abandonnée. Le bonus ne s'applique pas à l'objectif du jour ni aux paliers de série. Le plafond de 300 XP de durée par jour s'applique avant le bonus (le bonus maximal d'un jour est donc 75 XP).
- **Une seule source de vérité : la base** (`village_bonus_pct`, `village_bonus_pct_for`, `finish_study_session`). Copie TypeScript `village/domain/bonus.ts` pour l'affichage, avec un test qui compare pourcentages, plafond et arrondi au SQL.
- **Dans le grand livre d'XP, sans nouvelle table** : une ligne `village_bonus` (clé `session-bonus:<uuid>`, donc jamais payée deux fois), écrite dans la même transaction que l'XP de la séance. Elle compte pour le **niveau**, les **trophées** et le **solde à dépenser** ; elle ne compte **pas** pour la **ligue ni le classement de la semaine** (`weekly_leaderboard` et `weekly_league` l'ignorent) : on y compare la révision faite, pas la taille du village.
- **`finish_study_session`** est réécrite (nouvelle migration `20261203120000_village_bonus.sql`) : règle d'arrêt anticipé de D-66, moteur d'XP inchangé, puis bonus. Le récapitulatif stocké et la publication du fil contiennent le bonus.
- **Affichage** : « dont +N XP grâce à ton village » et une ligne « Bonus de ton village (+X %) » en fin de séance ; ce que rapporte chaque bâtiment et le total sur la page du village ; « XP en jeu » inclut le bonus pendant la séance.
- **Effet sur l'économie de D-65** : modeste par construction. Pour 5 séances de 45 min par semaine : +5 XP (cabane), +20 (cabane et atelier), +35, +55 (tout construit), sur 475 XP sans bonus, soit au plus environ +12 % de l'XP de la semaine. À réévaluer après usage.

### D-68 — « Focus engagé » : dans l'appli seulement, sans blocage du téléphone (validé par Charles à l'étape 0 de « Mon village », option C avec le guide A ; aucune dépense)

- **Ce que fait Revio** : pendant une séance, garder l'écran allumé quand le navigateur le permet (API _Screen Wake Lock_, redemandée au retour sur l'onglet) et le dire (« Écran maintenu allumé pendant la séance. ») ; au retour après avoir quitté l'appli ou l'onglet plus de 5 secondes, un message calme avec la durée (« Tu as quitté Revio pendant 1 min 20. Reviens vite, ta séance continue ! »). Le plein écran de D-33/D-58 existait déjà.
- **Ce que Revio ne fait pas, et le dit** : un site ne peut ni bloquer les autres applis ni couper les notifications. La page `/focus/concentration` l'explique et guide pas à pas l'activation de « Ne pas déranger » / « Concentration » sur iPhone et Android (les noms varient selon la marque et la version). Le lien est dans « Options » de l'écran de lancement.
- **Aucune pénalité** pour être parti : l'XP ne baisse pas, la séance continue. Le seul prix d'un arrêt reste celui de D-66.
- **Aucune donnée** : rien n'est envoyé ni stocké (pas de journal d'absences) ; tout reste dans l'appareil le temps de la séance. Aucune table, aucune migration, aucune librairie.
- **Natif non fait** : iOS (Screen Time / FamilyControls, accord spécial d'Apple, compte payant) et Android restent une décision séparée, avec l'accord explicite des deux fondateurs pour la dépense.

### D-69 — « Ma forêt » remplace « Mon village » : on plante des arbres avec l'XP (demandé par Charles, validé avec lui ; à relire par Stan : le bonus et la ligue sont touchés)

- **Remplace D-65 et D-67.** Plus de bâtiments : des arbres, tous différents mais toujours des arbres. L'XP reste la monnaie ; chaque arbre planté coûte de l'XP ; le but est une forêt.
- **Huit espèces** (convention Revio, prix décidés par la base) : sapin 40, bouleau 60, chêne 90, érable 120, cerisier 150, pin parasol 200, séquoia 300, arbre doré 500. Plusieurs arbres de la même espèce possibles. **Clairière de 25 places** (5 × 5) : au-delà, « ta clairière est pleine ».
- **Bonus d'XP** : **+1 % de l'XP de durée de chaque séance terminée par tranche de 100 XP plantés, 25 % au plus**. Les espèces sont cosmétiques : 1 000 XP plantés donnent +10 % quelle que soit la composition (on ne gagne rien à n'acheter que des sapins). Arrondi à l'XP entier le plus proche ; rien sans séance terminée ; rien pour une séance abandonnée. Le plafond de 300 XP de durée par jour s'applique avant le bonus. Même place dans le journal d'XP qu'avant : une ligne `forest_bonus` (clé `session-bonus:<uuid>`), comptée pour le niveau, les trophées et le solde, **pas pour la ligue ni le classement de la semaine**.
- **Écriture côté base uniquement** : `forest_buy` (SQL `security definer`) décide le prix, vérifie le solde et la place, écrit l'arbre de façon atomique (verrou consultatif par personne), avec la clé d'idempotence `purchase:<uuid>`. Le journal d'XP n'est jamais débité ; solde = XP gagnée − prix des arbres plantés.
- **Nouvelle migration `20261204100000_forest.sql`** (les migrations fusionnées ne sont pas modifiées) : nouvelle table `forest_trees` (propriétaire seulement, aucune écriture cliente), reprise de ce que le village avait vendu (cabane → chêne, atelier → cerisier, bibliothèque → pin parasol, fontaine → séquoia, au prix payé : le solde ne bouge pas), suppression des tables et fonctions du village, raison du journal `village_bonus` renommée `forest_bonus`, `finish_study_session` et les deux fonctions de classement réécrites. Elle fonctionne que les migrations du village aient été appliquées ou non.
- **Cosmétique, sans effet sur l'XP** (PR suivantes) : la scène isométrique de la forêt (rivière, fleurs, oiseaux, lucioles la nuit), et la croissance d'un arbre sur 3 jours selon sa date de plantation.
- **Nom** : « Ma forêt » (`/profil/foret`) ; l'ancienne adresse `/profil/village` redirige.

### D-70 — La forêt devient automatique : chaque séance terminée plante un arbre (demandée par Stan le 03/12/2026, remplace la boutique et le bonus de D-69)

- **Règle** (convention Revio) : pousse dès 10 min révisées, arbre dès 25, grand arbre dès 45 ; dans la dernière minute d'une séance planifiée, la durée prévue compte. Une séance planifiée arrêtée avant la fin (D-66) ne plante rien : seul l'arbre en cours meurt, la forêt existante ne perd rien.
- **Série** : le premier arbre du jour où la série atteint 3 jours est un cerisier, 7 un érable rouge, 21 un séquoia. Aucun multiplicateur.
- **La forêt se calcule** à partir des séances terminées, anciennes comprises : aucune nouvelle table. Supprimer une séance retire son arbre ; changer de fuseau peut déplacer un arbre rare. Pas de limite de places.
- **Boutique et bonus retirés** : nouvelle migration `20261204110000_automatic_forest.sql` (`finish_study_session` sans bonus, fonctions d'achat supprimées). La table `forest_trees` et les lignes `forest_bonus` du journal sont conservées ; le classement de la semaine continue d'ignorer ces lignes. L'XP n'ayant jamais été débitée, personne ne perd d'XP ni de niveau. Les arbres achetés ne sont plus affichés.
- **Privée** : rien de nouveau n'est visible par les amis.

### D-71 — « Réviser » sans choix de matière, avec la forêt sur la page (demandée par Stan le 03/12/2026, remplace le choix de matière de D-63/D-64 sur cet écran)

- **Lancement** : aucune matière n'est demandée ; les cinq durées (25, 45, 60, 90 min, chrono libre) sont visibles d'un coup, 45 min présélectionnée.
- **Sous le bouton** : le principe de la forêt, puis « Ma forêt » (niveau, XP, arbres, série, temps, séances, clairière).
- **Matière** : une séance ouverte depuis une matière (`/focus?matiere=…`) la garde et l'affiche, avec « Sans matière » pour la retirer. Une séance lancée directement n'a pas de matière : elle ne compte pas dans le temps par matière ni dans « Prêt à X % » (D-60).
- La suggestion de matière du prochain examen et la recherche de matière de cet écran sont retirées. Module `focus` (Charles) touché : à signaler dans la PR.

### D-72 — Console d'administration `/admin` et pages vues (demandée par Stan le 04/12/2026)

- **Console** `/admin` hors de l'app (pas de barre de navigation de l'app) : Vue d'ensemble, Audience, Utilisateurs
  (niveau, XP, série, temps de révision, séances, pages vues, dernière activité, fiche par compte), Activité
  (inscriptions, séances terminées, XP gagnée), Comptes (D-38). Accès : un compte Revio connecté **et** présent dans
  `public.app_admins` (Stan et Charles) ; les autres reçoivent une 404, les visiteurs sont envoyés à la connexion.
  Disponible sur Vercel comme le reste du site, sans clé secrète : tout passe par des fonctions `admin_*`
  (security definer) qui refusent les non-admins.
- **Pages vues** : table `page_views` (chemin, heure, compte si connecté), remplie par `track_page_view()` depuis
  le navigateur. Pas de cookie, d'IP, de navigateur ni de service tiers ; identifiants des adresses masqués
  (`:id`, `:code`) ; pages `/admin` et visites des admins non comptées ; effacement après 13 mois. Pas de
  visiteurs uniques pour les non-connectés (rien pour les reconnaître). La politique de confidentialité le dit.
- **Limites** : les chiffres commencent à la mise en ligne (rien avant) ; un tiers peut gonfler les vues
  « visiteurs » en appelant la fonction (pas de limitation de débit) ; la console est en lecture seule.

### D-73 — Une seule navigation : la barre en bas, sur tous les écrans (demandée par Charles le 04/12/2026, accord des deux fondateurs ; remplace D-29 et la disposition au choix)

- **Partout la même barre** : téléphone, tablette et ordinateur ont la barre flottante Violet profond en bas, centrée, 560 px au plus. Plus de barre latérale, plus de barre en haut, plus de réglage « Disposition du menu ».
- **Cinq cibles à égale distance** : Accueil, Notes, **Réviser** (bouton en relief au milieu, Focus), Social, Forêt (`/profil/foret`). Chaque onglet montre son icône et son nom ; le badge des notifications non lues reste sur Social.
- **En-tête** : logo, avatar (profil), thème, déconnexion. Les sous-pages de Notes se joignent depuis la page Notes ; la carte « En ce moment » du menu latéral disparaît avec lui.
- **Base** : la colonne `user_settings.nav_layout` reste en place, inutilisée (une migration fusionnée ne se modifie pas, et la supprimer n'apporte rien).

### D-74 — « Mes notes » : la page du téléphone sur tous les écrans (demandée par Charles le 04/12/2026, accord des deux fondateurs ; remplace la mise en page web de D-50)

- **Une seule mise en page** : moyenne générale, « Quelle note viser ? », deux tuiles (Matières et notes, Examens à venir), objectif de moyenne. Plus de grandes cartes de matières ni de frise sur la page sur ordinateur.
- **Retirés** : « À réviser en priorité » (tuile, section, page `/notes/priorites`, et son « Réviser N min ce soir »), la bascule Trimestre / Année, « Envoyer depuis mon téléphone ». Les conseils de révision reviendront dans le planning (suggestions Revio).
- **Importer un relevé** devient le bouton principal ; « Ajouter une matière » le second. Sur `/notes/importer`, un seul panneau à la fois (`#importer` ou `#ajouter-matiere`) ; le panneau caché garde ce qui a été tapé.
- **La carte de la moyenne** mène à « Matières et notes », qui liste toutes les matières (plus de liste « Toutes mes matières (N) ») et rappelle la convention de calcul Revio.
- Module `academic` (Stan) touché, avec son accord.

### D-75 — Accueil : les carrés forment une bande violet → bleu (choisie par Charles le 04/12/2026 parmi trois propositions, variante B ; accord des deux fondateurs)

- Les quatre carrés (niveau, série, séances, amis) prennent chacun leur part d'un même dégradé `#7B2FF7` → `#2563EB`, de gauche à droite : côte à côte, ils se lisent comme un seul ruban. Texte blanc (5,2:1 au moins), barre de niveau blanche.
- Les anciennes teintes (citron, rose, lilas, violet profond) des carrés disparaissent. Calcul de la bande : `src/components/revio/band-gradient.ts`, testé.
- Accueil (Stan) touché, avec son accord ; les cartes des carrés sont dans `gamification`, `focus` et `social` (Charles).

### D-76 — Pastilles de catégories en « feuille » (choisie par Charles le 04/12/2026 parmi trois propositions, variante 3 ; accord des deux fondateurs)

- Forme de feuille (deux coins arrondis, deux pointus), liseré violet → bleu ; choisie, la feuille se remplit du dégradé et son texte passe en blanc ; elle penche un peu au survol (pas avec les animations réduites).
- Classes communes `leaf-chip` (pastille cliquable) et `leaf-chip-tag` (étiquette en lecture seule) dans `src/app/globals.css`.
- Appliquée aux choix « Ajouter un examen » (type, matière, jour proche), aux idées de matières d'une fiche (Social) et à l'étiquette de type d'une matière (Spé, tronc commun, option). L'agenda n'est pas repeint (il sera retiré par la PR planning) ; les cartes de matières du simulateur seront revues avec lui.

### D-77 — Boutons : petite levée au survol et onde au clic (mission UI/UX du 04/12/2026, accord des deux fondateurs)

- Au niveau du `Button` shadcn (donc partout, `ChunkyButton` compris) : les boutons pleins montent de 2 px avec un halo violet doux au survol, sur une courbe « ressort » ; au clic, ils rétrécissent un peu et une onde de la couleur du texte part du centre puis s'efface.
- L'onde vit dans `::after` (`src/app/globals.css`), sans rien découper. Avec les animations réduites (préférence du système ou réglage Revio), rien ne bouge et l'onde disparaît.

### D-78 — Célébrations : une même animation légère pour chaque étape accomplie (accord des deux fondateurs, 04/12/2026)

- **Quand** : séance terminée (au-dessus du minimum), passage de niveau (plus fort), objectif de moyenne atteint (une fois par appareil et par objectif), note ajoutée, examen ajouté, coffre des quêtes du jour, encouragement envoyé.
- **Quoi** : quelques confettis aux couleurs de la charte (`canvas-confetti`, déjà présent) partant de l'élément, et une courte pulsation lumineuse sur lui (0,9 s). Rien ne bouge en continu.
- **Désactivable** : jamais avec `prefers-reduced-motion` ni avec « Réduire les animations » ; nouveau réglage « Célébrations » dans Profil > Apparence (sur l'appareil, `localStorage`, rien sur le compte).
- **Code** : règles pures et tailles dans `src/components/revio/celebration.ts` (tests Vitest), `celebrate()` dans `confetti.ts`, `<CelebrateOnMount>` pour ce qui s'affiche une fois accompli. Aucune donnée ni table nouvelle ; l'XP reste calculée par la base. Modules `academic` (Stan) et `focus`/`gamification` (Charles) touchés.

### D-79 — « Réviser » allégé, carte de niveau enrichie, arbre en 4 stades (accord des deux fondateurs, 04/12/2026)

- **Lancement** : l'en-tête « Nouvelle session de focus » est retiré ; restent « Prêt à réviser ? » et « Combien de temps ? ». Dans « Options », seul « Avec un ami » (Bientôt, avec son aperçu) reste. La case « Partager avec mes amis » disparaît : chaque séance suit le réglage « Partager mes séances par défaut », rappelé dans « Options » avec un lien vers les réglages. Le guide « Ne pas être dérangé·e » est proposé pendant la séance (plein écran et panneau).
- **Carte de niveau** : barre dégradée violet → bleu qui se remplit à l'apparition, reflet lumineux qui la parcourt (coupés avec le mouvement réduit), XP dans le niveau / taille du niveau, XP restante et pourcentage.
- **Arbre de la séance** : 4 stades visibles — Graine, Pousse, Arbuste, Arbre — aux seuils de D-70 inchangés (0, 10, 25, 45 min). Les tailles sont renommées partout (« Arbre » → « Arbuste », « Grand arbre » → « Arbre ») ; aucune donnée ne change. L'XP affichée pendant la séance reste une estimation, le total officiel est calculé par la base.
- Modules `focus`, `gamification`, `forest` (Charles) et `profile` (textes des réglages) touchés.

### D-80 — « Ma forêt » suit l'heure de l'appareil (accord des deux fondateurs, 04/12/2026)

- Le ciel de la scène ne dépend plus du thème clair/sombre mais de l'heure locale de l'appareil : aube 6 h–8 h, jour 8 h–19 h, crépuscule 19 h–21 h, nuit 21 h–6 h (convention Revio, `src/modules/forest/domain/sky.ts`, testée). Étoiles au crépuscule et la nuit ; lune et lucioles la nuit. Vérifié chaque minute.
- Avant que la page connaisse l'heure (premier rendu serveur), le thème décide comme avant (clair = jour, sombre = nuit).
- Lecture seule : aucune donnée, aucun effet sur l'XP ou les arbres. Le mouvement s'arrête toujours avec le mouvement réduit.

### D-81 — « Ajouter un examen » pas à pas (accord des deux fondateurs, 04/12/2026)

- Une question à la fois : « Quel examen ? » → « Quelle matière ? » → « Quel jour ? » → « Quelle heure ? ». Chaque question apparaît quand la précédente a une réponse (glissement court, coupé avec le mouvement réduit) ; le focus passe à la nouvelle question.
- Retour possible : bouton « Retour » et réponses déjà données affichées en petits boutons pour revenir à n'importe quelle question, sans perdre les autres réponses.
- Au doigt ou à la souris, choisir passe à la suite ; au clavier, les flèches choisissent seulement et « Continuer » passe à la suite (pas de saut involontaire).
- La carte récapitulative et « Ajouter l'examen » restent en bas, actifs dès qu'un type et un jour sont choisis (matière et heure facultatives). Même action serveur `addExam` qu'avant ; rien ne change en base. Module `academic` (Stan) touché.

### D-82 — Simulateur et scénarios plus lisibles, comparaison A/B (accord des deux fondateurs, 04/12/2026)

- **Couleurs** : chaque matière garde sa couleur (sinon une couleur de la palette selon sa place), chaque scénario enregistré une couleur de la palette (carte, point sur la piste). La comparaison utilise violet pour A et rose pour B. Décoratif : chaque valeur reste écrite.
- **Sections** : Simulateur, « Quelle note me faut-il ? », Scénarios, puis « Comparer deux scénarios ».
- **Résultats animés** : chaque moyenne recalculée apparaît avec un léger zoom et l'écart avec aujourd'hui (+/−) ; les nouvelles cartes et les points de la piste glissent en place. Tout est coupé avec le mouvement réduit.
- **A/B** : deux listes (« Aujourd'hui » ou un scénario enregistré), moyenne générale et mention de chaque côté, le meilleur des deux signalé, l'écart en points, puis un tableau matière par matière (A, B, écart). Calcul pur `compareScenarios` dans `src/modules/academic/domain/scenario-compare.ts` (tests Vitest) ; les calculs existants (`projectScenario`, `projectAverage`) ne changent pas.
- Indicatif, convention Revio. Aucune donnée nouvelle ; module `academic` (Stan) touché.

### D-83 — Groupes : « Mes groupes » / « Créer un groupe » plus vivants (accord des deux fondateurs, 04/12/2026)

- Deux grands choix en haut de l'onglet Groupes : « Mes groupes (n) » et « Créer un groupe » (ouvert d'office quand on n'a encore aucun groupe ; après une création, on revient sur « Mes groupes »).
- Cartes : entrée en cascade, légère élévation au survol, avatars colorés (une couleur par membre, la même que son segment de barre), barre commune qui se remplit à l'apparition, pourcentage de l'objectif et liste des membres avec leurs minutes.
- Liste vide illustrée (dessin en code) avec « Créer mon premier groupe ». Formulaire : idées de nom, objectif en pastilles (5, 10, 15, 20 h) ou nombre libre, aperçu en direct.
- Ce que le serveur ne sait pas encore faire (photo/emoji du groupe, discussion, défis entre groupes) est affiché avec `<NotImplemented />`. Aucun changement de modèle de données ni d'action serveur. Tout mouvement s'arrête avec le mouvement réduit.

### D-84 — Le calendrier est retiré ; le planning devient des conseils Revio sur 3 jours (demandé par Charles, avec l'accord des deux fondateurs pour ce lot)

- **Retiré** : la page `/agenda` (vues jour, semaine, mois, ajout rapide, saisie détaillée, validation des cours, légende, éléments « bientôt »), la carte « Prochains événements » de l'Accueil, le lien « Planifier mes révisions » de Réviser, « Placer dans mon emploi du temps » et « Voir ma semaine » de « Répartir mon temps », l'ancien générateur de séances (S-17) avec Accepter / Verrouiller. `/agenda` répond 404.
- **Remplacé par** la carte « Conseils Revio pour 3 jours » (Accueil et Réviser) : pour aujourd'hui, demain et après-demain, une ou deux matières, une durée suggérée et la raison (examen proche, objectif à rattraper, premier tour, garder le niveau). « Lancer » (aujourd'hui) ouvre Réviser avec la matière choisie. Affiché comme des suggestions Revio, convention Revio et pas une méthode officielle.
- **Calcul** : `src/modules/planning/domain/advice.ts` (`adviseNextDays`, pur, testé) et `advice-inputs.ts` (depuis le tableau de bord de Notes). Budget = objectif quotidien des Réglages ; poids = score de priorité de Notes, renforcé par un examen à 7 jours ou moins ; variété d'un jour à l'autre. Rien n'est enregistré.
- **Données** : aucune table supprimée, aucune migration. `calendar_events` et `event_checks` restent (lus par « Répartir mon temps » et l'événement en cours ; dans l'export et la suppression du compte), sans écran pour les modifier.
- « Répartir mon temps » garde son aperçu de la semaine, comme suggestion seulement.

### D-85 — Modifier l'XP d'un compte depuis la console (demandée par Stan le 04/12/2026)

- Sur la fiche `/admin/utilisateurs/<id>` : ajouter / retirer de l'XP, ou fixer le total, avec un motif facultatif.
- Seule voie : `admin_adjust_xp()` (security definer, admins uniquement). Elle ajoute une ligne `adjustment` au journal
  (rien n'est modifié ni effacé), recalcule `user_stats.total_xp` et note l'auteur dans `admin_xp_adjustments`.
  Clé `admin:<uuid>` : une demande répétée ne compte qu'une fois. Total jamais négatif, 10 000 XP d'écart au maximum.
- Une correction change le total et le niveau, **pas** le classement ni la ligue de la semaine ; les trophées obtenus
  restent.

### D-86 — Retrait des maquettes et des réglages superflus (demandé par Stan le 03/12/2026)

- **Retiré** : les écrans `/apercu` ; les 3 rythmes de révision et « Appliquer le scénario réaliste » (Scénarios) ; « Avec un ami » (Bientôt) dans les options de Focus ; la maquette des Rappels ; l'exemple de profil d'ami (`/social/amis/[id]`) ; les autres éléments d'exemple encore liés à ces écrans.
- **Choix de langue** retiré : les réglages sont en français. Le cookie de langue n'est plus lu.
- **Restent marqués « Bientôt »** : des lignes du bilan de séance.
- Aucune migration. Modules de Charles touchés : Focus et Social.

### D-87 — Emoji du groupe, sans photo (Charles, avec l'accord des deux fondateurs, 08/12/2026)

- Un groupe peut avoir un **emoji** pris dans une liste fermée de 16 (`GROUP_EMOJIS`, la même liste que le `check` de la
  migration `20261208100000_group_emoji.sql`) ; 📚 est proposé à la création, « Aucun » garde l'icône par défaut.
- Seule la personne qui possède le groupe le change (`set_group_emoji`, security definer), comme le reste du groupe.
- **Pas de photo** : pas d'envoi d'image par des utilisateurs potentiellement mineurs, rien à modérer ni à stocker. Pas de
  texte libre non plus.
- La discussion de groupe et les défis entre groupes restent marqués `<NotImplemented />` (PR suivantes).

### D-88 — Discussion de groupe, avec la modération des commentaires (Charles, avec l'accord des deux fondateurs, 08/12/2026)

- Chaque groupe a une **discussion** (migration `20261208110000_group_messages.sql`), lue et écrite par ses **membres
  seulement** : pas par une personne seulement invitée, plus par un ancien membre. Ses messages restent pour le groupe
  après son départ ; la suppression du compte les efface.
- Mêmes garde-fous que les commentaires (D-46), imposés par la base : 280 caractères, **pas de lien**, 20 messages au plus
  par personne et par 10 minutes, pas de modification ; suppression par l'auteur ou par la personne qui possède le groupe ;
  signalement (masqué aussitôt pour qui signale, pour tous sauf l'auteur après 2 personnes), blocage (messages masqués
  dans les deux sens). Personne n'est alerté : relecture à la main dans Supabase (`group_message_reports`).
- Les membres qui ne sont pas amis voient le pseudo de l'auteur, comme dans la barre du groupe.
- **Aucune notification ni compteur de non-lus** (anti-pression) : la discussion se lit en ouvrant le groupe ; les
  50 derniers messages sont affichés, sans temps réel (la page se met à jour après un envoi ou au rechargement).
- Dans l'export des données : tes messages et tes signalements. Les défis entre groupes restent marqués `<NotImplemented />`.

### D-89 — Défis entre groupes (Charles, avec l'accord des deux fondateurs, 08/12/2026)

- La personne qui possède un groupe **défie un ami** ; l'ami répond dans les 48 h avec **un groupe qui lui appartient**, ou
  refuse. Personne ne peut chercher des groupes : ils restent privés, seuls les deux propriétaires choisissent
  (migration `20261208120000_group_challenges.sql`).
- **Convention Revio** : 7 jours ; score = minutes **publiées dans le fil** pendant le défi par les membres actuels, divisées
  par le nombre de membres (une moyenne, pour qu'un petit groupe puisse gagner) ; égalité possible ; **pas d'XP**. Jamais
  une séance privée, une matière ou une note.
- L'autre groupe ne voit que le nom, l'emoji, le nombre de membres et la moyenne : **jamais un nom de membre**.
- Un défi ouvert (en attente ou en cours) par groupe ; chacun des deux propriétaires peut l'arrêter ; le résultat reste
  affiché 7 jours. Une notification pour l'invitation seulement (« défie un de tes groupes »), rien pendant le défi.
- Avec cette PR, plus aucun élément des groupes n'est marqué `<NotImplemented />` ; la photo de groupe n'est pas prévue
  (D-87).

### D-90 — Variante B « Terrain de jeu » (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Choisie parmi les trois prototypes de `/design-system/refonte` (PR « Add redesign prototype page with three variants »,
  compte rendu `docs/refonte/README.md`). Codée en plusieurs PR : coque (celle-ci), Notes, suppressions, Réviser et
  forêt, Amis.
- **Ordre des fonctions** qui fixe ce qui est mis en avant : 1. les notes (moyennes, « et si », note à viser) ; 2. leur
  suivi dans le temps ; 3. réviser et faire pousser sa forêt ; 4. les amis (binôme, groupes) ; 5. le reste, en bonus,
  jamais au premier plan.
- **Navigation** : Notes · Réviser (bouton central) · Forêt · Amis. Plus d'onglet Accueil : l'app s'ouvre sur Notes
  (`HOME_PATH = /notes`) et `/accueil` redirige vers Notes. « Plus » (profil, trophées, statistiques, réglages) reste
  derrière l'avatar ; classement, duels et fiches sont des liens de « Amis » (`/social`).
- **Fond** : la page dérive du blanc vers un bleu à peine perceptible (`#FFFFFF` → `#EEF5FF`), et en sombre de `#14141E`
  vers `#101A30`. Cartes et couleurs de marque inchangées ; contrastes mesurés dans `page-background.test.ts`.

### D-91 — Supprimer sans peur : confirmer, puis 6 secondes pour annuler (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Variante B (D-90). Supprimer une note, une matière ou un relevé importé ouvre une confirmation qui liste **ce qui sera
  effacé** et **ce qui reste**. Après « Supprimer », l'élément disparaît et un message propose « Annuler » pendant
  **6 secondes** : l'appel au serveur n'a lieu qu'à la fin de ce délai. Quitter ou masquer la page exécute ce qui attend.
- **Relevé importé** : chaque import devient une ligne de `grade_imports` (migration `20261227100000_grade_imports.sql`,
  propriétaire seulement). Le supprimer efface les matières qu'il a créées, avec toutes leurs notes, et les notes qu'il a
  ajoutées à des matières existantes ; les matières d'avant restent. Les imports faits avant cette migration ne sont pas
  rattachés et ne peuvent donc pas être supprimés d'un coup.
- Supprimer une matière retire aussi ses notes hypothétiques des scénarios ; un scénario vide est supprimé.

### D-92 — Réviser suggère une matière, la forêt montre la semaine (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Variante B (D-90). Remplace en partie D-71 (« aucune matière n'est demandée ») : la matière reste **facultative**, mais
  Réviser propose de la choisir. Revio présélectionne la matière **la plus loin de son objectif** (même règle que
  « Matière à travailler », convention Revio), ou « Sans matière » quand il n'a rien à suggérer.
- Chaque durée montre l'arbre qu'une séance terminée fait pousser (mêmes seuils que D-70 : pousse 10 min, arbuste
  25 min, arbre 45 min).
- « Ma forêt » devient un onglet à part entière : plus de lien « Retour au profil ». En tête, **« Mon jardin cette
  semaine »** (lundi à dimanche, arbres et temps par jour) et **le prochain arbre rare** avec les jours de série qui
  manquent. Aucune donnée nouvelle : tout vient des séances existantes.

### D-93 — Social : le binôme en tête, « Encourager », le reste dans « Plus » (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Variante B (D-90). Sur Social, **« Ton binôme »** passe en tête de page : série à deux, « Rejoindre » quand le binôme
  révise (même règle que D-62), sinon « Réviser maintenant », et **« Encourager »**. Sans binôme : une illustration, la
  règle de la série, puis la proposition (ou « Ajoute d'abord un ami »).
- **Encourager** : une notification `buddy_cheer` « t'encourage à réviser aujourd'hui. », **sans texte libre**
  (utilisateurs potentiellement mineurs), envoyée par la fonction `cheer_buddy()` (`security definer`), au binôme
  accepté seulement, **une fois par jour** et par personne (clé `cheer:<binôme>:<expéditeur>:<jour local>`).
  Migration `20261227110000_buddy_cheer.sql`, cas RLS ajoutés.
- Le classement (ligue), le duel en cours, les liens Duels / Classement / Fiches et les groupes vont dans le pli
  **« Plus : classement, duels, groupes, fiches »**. Les notifications restent visibles.
- Le « défi du jour à deux » du prototype n'est **pas** construit (pas de faux bouton).

### D-94 — Tout le site selon la maquette téléphone de la variante B (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Charles demande que toute l'application suive la maquette « Revio sur téléphone » (#180), en 6 PR : coque, Notes,
  Réviser, Forêt, Amis, menus déroulants.
- **Coque** : l'en-tête n'a plus le logo « Revio », l'avatar, le thème et la déconnexion côte à côte. À gauche, le rond
  « R » (retour à Mes notes) ; au milieu, **le titre de la page sur la même ligne** ; à droite, **« TOI »**, qui ouvre un
  menu avec tout ce qui n'a pas d'onglet : notifications, profil et niveau, trophées, statistiques, classement, duels,
  fiches, groupes, réglages, thème, déconnexion. Le titre de Social devient « Mes amis ».
- **Choix** : menu déroulant quand la liste est longue ou variable (matière, ami, coefficient, type…) ; pastilles
  gardées pour 2 à 5 choix fixes (durée, objectif), comme sur la maquette.

### D-95 — Binôme : carte violette, défi du jour à deux, encouragement en emoji (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Maquette téléphone (D-94). « Ton binôme » devient la **carte violette** : les deux avatars, « 🔥 N jours de série à
  deux », le bouton citron « X révise : rejoindre » (ou « Réviser maintenant »), le rendez-vous, l'encouragement.
- **Défi du jour à deux : 25 min chacun.** Calculé en vrai par `buddy_today()` (`security definer`) à partir des séances
  **terminées** aujourd'hui (fuseau de l'appelant) de chacun, **plafonnées à 25 min** : l'autre ne voit que « fait » ou
  la distance au but, pas son temps total. Aucune donnée nouvelle n'est stockée. 25 min est une convention Revio.
- **Encourager** : un emoji parmi 💪 🔥 👏 🌱, toujours une fois par jour, jamais de texte libre (utilisateurs
  potentiellement mineurs). `cheer_buddy(p_emoji)` remplace `cheer_buddy()` ; la notification garde l'emoji dans la
  nouvelle colonne `notifications.cheer` (contrainte sur la liste ; le client ne peut modifier que `read_at`).
- Migration `20261228100000_buddy_duo.sql`, cas RLS ajoutés (emoji inconnu refusé, une fois par jour, sans binôme,
  anonyme, défi plafonné et symétrique, fonction interne non appelable).

### D-96 — Notes épurée, Mes matières à deux tuiles, Réviser aux couleurs du site (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Mes notes** : la tuile « Matières et notes » et les trois petits liens (« Quelle note viser ? », « Mes scénarios »,
  « Répartir mon temps ») sont retirés. « Et si j'avais… » et son lien « Simulateur complet » restent ; les scénarios
  et le calcul de la note à viser restent dans le simulateur. Les pages `/notes/matieres` et `/notes/temps` existent
  toujours (adresses directes, liens depuis d'autres pages).
- **Mes matières** : deux matières en grandes tuiles (moyenne, courbe, note à viser), les autres dans un **menu
  déroulant** « Voir une autre matière » qui amène la matière choisie dans la seconde tuile. Rien n'est enregistré.
- **Menus déroulants aux couleurs de Revio** : `ThemedSelect` (`src/components/revio/themed-select.tsx`) enveloppe le
  `NativeSelect` de shadcn, en lilas (cartes claires) ou en blanc translucide (cartes violettes). Plus de boîte blanche.
- **Réviser** : « Quelle matière ? » n'est plus un encadré blanc ; « Conseils Revio pour 3 jours » devient une carte
  violette (jour actuel cerclé de citron, raisons en pastilles de couleur, bouton « Lancer » citron).

### D-97 — Page d'une matière colorée et sobre, relevé supprimé en un clic (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Page d'une matière** : en-tête aux couleurs de sa tuile sur « Mes notes » (même teinte, emoji de la matière),
  moyenne, courbe et « Vise X au prochain ». Chaque note est une ligne simple dont la valeur est dans une pastille de
  couleur selon la note (rose sous 10, lilas de 10 à 12, bleu de 12 à 16, citron dès 16). **Ces seuils sont une
  convention Revio**, décorative : la note reste écrite. Ton volontairement sobre (pas d'emoji par note, pas
  d'animation de rebond), un seul bouton plein « Ajouter une note ». Le retour mène à « Mes notes », y compris après
  la suppression de la matière.
- **Relevé importé supprimé en un clic** : plus de fenêtre de confirmation pour un relevé. La ligne dit déjà ce qui part
  et ce qui reste, et « Annuler » reste proposé 6 s (D-91). Les relevés qui ont touché la matière sont aussi listés sur
  sa page, supprimables de la même façon. Les suppressions d'une note ou d'une matière gardent leur confirmation.

### D-98 — Tuiles de « Mes matières » sobres (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Même ton que la page d'une matière (D-97) : la tuile garde sa couleur pastel, la moyenne, la courbe et la note à
  viser, avec un petit emoji dans un carré. Plus d'inclinaison ni de saut au survol (seuls un liseré et une ombre
  légère), chiffres moins épais, et plus d'emoji dans le menu « Voir une autre matière ».

### D-99 — « Toutes mes matières » en lignes dépliables, « Et si j'avais… » en couleurs (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Mes matières** : les deux premières matières restent en tuiles. Le menu déroulant « Voir une autre matière »
  (D-96) est remplacé par une section dépliable « Toutes mes matières » : une ligne par matière, à sa couleur, avec le
  nom, le coefficient, la note à viser, la moyenne et une barre sur 20. La liste défile si elle est longue ; chaque
  ligne ouvre la matière.
- **Et si j'avais…** : carte en dégradé rose → violet → bleu, comme le bandeau de la moyenne ; note essayée en citron,
  curseur citron, résultats sur une pastille citron (moyenne générale) et blanche (matière).

### D-100 — « Lancer » d'un conseil démarre la séance tout de suite (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Sur « Conseils Revio pour 3 jours », le bouton du jour devient « Lancer N min » : un appui démarre **immédiatement**
  une séance minutée de la durée conseillée, sur la matière conseillée, sans repasser par le formulaire. Le partage suit
  le réglage « Partager mes séances par défaut », comme le formulaire. L'écran de séance s'ouvre aussitôt.
- Pendant une séance en cours, le bouton n'est pas proposé (une séance à la fois). Les durées conseillées restent une
  convention Revio (D-84).

### D-101 — Amis en couleurs (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Chaque section de « Mes amis » a sa teinte, celles des tuiles de matières : fil d'activité en bleu, demandes reçues en
  rose, mes amis en violet, ajouter un ami en citron ; l'icône dans un carré de la couleur forte, le titre dans le foncé
  de la teinte. « En révision maintenant » devient une carte en dégradé rose → violet, avec un point citron qui pulse
  (immobile si l'appareil réduit les animations). Les liens (notifications, duels, classement, fiches) ont chacun une
  pastille de couleur ; « Plus » est un bouton en dégradé.
- Purement visuel : aucune donnée, règle ou visibilité ne change.

### D-102 — Ligue et binôme en couleurs (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Ligue** : carte en dégradé bleu → violet avec une bulle citron ; médaille du palier (🥉 🥈 🥇, décorative, le palier
  reste écrit), jours restants en pastille, ma ligne en citron, places gagnées en pastille blanche.
- **Binôme actif** : série à deux en citron, défi du jour dans un encadré translucide avec ma barre en bleu et celle du
  binôme en rose (citron une fois l'objectif atteint), un contour coloré par avatar, une teinte par encouragement, et
  « Rendez-vous et réglages » sur un lilas clair au lieu d'un encadré blanc.
- **Binôme à proposer** : carte en dégradé rose → lilas, titre en rose foncé. Purement visuel.

### D-103 — Menu déroulant des matières en couleurs (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Partout où l'on choisit une matière (Réviser, « Et si j'avais… », simulateur, scénarios, calcul de la note à viser,
  examens), le menu natif est remplacé par `SubjectPicker` : une ligne par matière, à la couleur de sa tuile de
  « Mes matières », avec son emoji et, selon l'écran, sa moyenne et son coefficient ou « Suggérée ».
- Base : le `Select` de shadcn/ui (Radix), ajouté depuis le dépôt officiel de shadcn (le registre web n'est pas joignable
  depuis l'environnement de développement), sans réécriture. Clavier : flèches, saisie de lettres, Entrée, Échap.
- Les autres menus (type d'examen, niveau, amis…) restent natifs. Dans le formulaire d'examen, un choix de matière fait
  passer à l'étape suivante (un choix dans la liste est toujours volontaire).

### D-104 — Réviser allégé, conseils reliés à « Examens à venir » (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- « Le principe de la forêt » quitte Réviser (le formulaire dit déjà l'arbre gagné et ce qui arrive si on s'arrête).
- « Conseils Revio pour 3 jours » perd son paragraphe d'explication ; il reste la mention courte « Convention Revio ».
- Les conseils étaient déjà calculés à chaque affichage à partir des examens. Désormais, chaque jour affiche aussi les
  examens de « Examens à venir » prévus ce jour-là (lien vers le calendrier), et la page se relit quand on revient sur
  l'onglet : un examen ajouté, déplacé ou supprimé ailleurs se voit sans recharger.

### D-105 — Menu coloré aussi pour la matière des fiches (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- Le choix de matière des fiches de révision (Amis › Fiches) utilise lui aussi `SubjectPicker` (D-103) : « Aucune »,
  les matières usuelles en couleurs, puis « ✏️ Autre (à écrire) », qui ouvre le champ pour écrire son nom.
- La liste reste générique (jamais lue dans les matières de la personne) : les fiches sont visibles des amis.

### D-106 — Accueil et connexion au style de l'application, très animés (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Pages concernées :** la page d'accueil publique et les pages de connexion (connexion, mot de passe oublié, nouveau mot de passe).
- **Style de l'application repris :**
  - fond blanc → bleu pâle ;
  - cartes en dégradé violet ;
  - citron pour les récompenses ;
  - tuiles pastel des matières ;
  - titres en dégradé.
- **Interactions :**
  - cartes qui s'inclinent vers la souris ;
  - confettis ;
  - matières qui défilent ;
  - ciel qui dérive et suit la souris ;
  - barre de lecture en haut de page.
- **Nouvelles démos :**
  - « Chaque séance, un arbre » sur l'accueil : choisir une matière et une durée, l'arbre pousse, le planter ;
  - sur la connexion, toucher une matière donne sa note à viser.
  - Ce sont des exemples marqués « Données d'exemple ». Les tailles d'arbre et l'XP viennent du vrai moteur.
- **Remplace la règle « rien ne bouge en boucle »** qui figurait dans le README du module `landing` :
  - ce qui boucle se met en pause avec un bouton (WCAG 2.2.2), et le choix est retenu ;
  - avec `prefers-reduced-motion`, rien ne boucle ni ne flotte.
- **Contenu inchangé :** mêmes textes, mêmes promesses (une seule prochaine évaluation, convention Revio), aucun tarif ni témoignage.

### D-107 — Simulateur et scénarios avec l'ADN de l'accueil (Charles, avec l'accord des deux fondateurs, 27/12/2026)

- **Simulateur :**
  - carte en dégradé violet, menu de matière coloré ;
  - la note dans une bulle à la couleur de la matière, qui rebondit à chaque changement ;
  - curseur citron et notes toutes prêtes en un geste (8, 10, 12, 14, 16, 18) ;
  - résultats en tuiles : la matière en pastel, la moyenne générale en citron, la mention en rose ;
  - confettis à l'enregistrement, selon le réglage des célébrations.
- **Scénarios :**
  - piste en dégradé ;
  - propositions « note à obtenir » en cartes violettes avec le chiffre en citron, « Et si » en tuiles pastel ;
  - mes scénarios en tuiles pastel qui se soulèvent au survol ;
  - « Nouveau scénario » en carte rose → violet → bleu, avec confettis à l'enregistrement.
- **Comparaison :** A en violet, B en rose ; la meilleure est entourée de citron.
- **Calcul de la note à viser :** résultat en carte bleu → violet.
- **Rien ne boucle dans l'application :** les animations jouent une fois (au changement, au survol) et suivent les animations réduites.
- **Calculs, textes et mentions inchangés :** convention Revio, une seule évaluation à la fois.

### D-108 — Le fil d'activité en publications (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Le choix :** après plusieurs séries de maquettes (`/design-system/fil`, non fusionnées), Charles a retenu le format « publications », avec les codes d'un réseau social et l'habillage Revio.
- **Rangée de stories en haut du fil :**
  - « ＋ Ta séance » mène à Réviser ;
  - puis les amis, d'abord ceux qui révisent en ce moment, avec l'anneau dégradé et « en séance » ;
  - uniquement des données que Social montre déjà.
- **Chaque séance devient une publication :**
  - l'auteur, « Séance Focus » et quand ;
  - une image en dégradé Revio, choisie de façon stable à partir de l'identifiant, avec l'emoji de la matière (si elle est partagée), la durée et l'XP ;
  - un palier de série montre la flamme.
- **Réactions :**
  - Bravo, éclair, cœur et commentaires restent les mêmes boutons, branchés sur la base ;
  - un double-tap sur l'image envoie le bravo, en appuyant sur le vrai bouton, qui reste le chemin accessible. Il ne le retire jamais.
- **Inchangé :** jamais de note. Les fiches partagées gardent leur carte.
- **Suite :** la photo de fin de séance (D-109), dans une PR séparée.

### D-109 — Photo de fin de séance : amis seulement, 24 heures, signalable (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Le choix :** à la fin d'une séance, on peut ajouter une photo prise sur le moment (bureau, fiches) à sa publication du fil (D-108), avec une légende facultative de 120 caractères au plus.
- **Où :**
  - sur le bilan de la séance ;
  - sur sa propre publication dans le fil, pendant 30 minutes.
- **Protections, toutes dans la base (migration `20261229100000_post_photos.sql`) :** les utilisateurs peuvent être mineurs.
  - **Qui la voit :** l'auteur et ses amis seulement, comme la publication ; jamais une personne bloquée.
  - **Quand elle s'ajoute :** une seule photo par séance, par l'auteur, dans les 30 minutes qui suivent ; jamais sur une fiche.
  - **Durée :** illisible au bout de 24 heures, puis effacée par `purge_expired_post_photos()`, appelée à chaque lecture du fil (pas de tâche planifiée). L'auteur peut la supprimer avant.
  - **Signalement :** comme les commentaires. Elle disparaît aussitôt pour celui qui signale, puis pour tous sauf l'auteur après 2 signalements (convention Revio). Personne n'est alerté automatiquement.
  - **Contenu :** pas de lien dans la légende. Le navigateur redimensionne la photo (1080 px) et la réenregistre en JPEG, ce qui retire les métadonnées (lieu, téléphone). Le serveur vérifie le vrai format (premiers octets) et la taille (≤ 300 Ko environ).
- **Stockage :**
  - **Le choix :** la photo est en base64 dans la ligne, pas dans Supabase Storage. Ainsi toute la règle tient dans la RLS, testée sur PGlite comme le reste, et la purge à 24 h garde la table petite.
  - **Comment elle est servie :** par `/social/photo/<id>`, après la vérification RLS, avec `Cache-Control: private`.
  - **Plus tard :** un passage à Storage reste possible sans changer les écrans.
- **Textes et export :** la politique de confidentialité, les conditions et l'export de données sont mis à jour.
- **Non vérifié :**
  - les limites exactes de l'offre gratuite de Supabase ;
  - la capture photo sur de vrais iPhone et Android ;
  - le point légal du consentement parental pour les moins de 15 ans en France (à faire valider).

### D-110 — Synchroniser ses notes depuis Pronote (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Le choix :** relier son propre compte Pronote pour que ses notes arrivent toutes seules dans Revio. Pronote seulement pour l'instant ; École Directe plus tard (il faudrait garder le mot de passe de l'élève, trop risqué pour des comptes de mineurs).
- **Bibliothèque :**
  - Pronote n'a pas d'API officielle. Revio utilise `pawnote` 1.6.2 (GPL-3.0-or-later), côté serveur seulement. Revio est hébergé, pas distribué : la GPL n'oblige donc à rien tant que le code n'est pas distribué. À revoir si le dépôt devient public ou si l'appli est distribuée.
  - `jsqr` 1.4.0 (Apache-2.0) lit le QR code dans le navigateur.
- **Connexion :**
  - La connexion se fait par le QR code de l'application mobile Pronote et son code à 4 chiffres. Aucun mot de passe n'est demandé ni gardé.
  - Revio garde la clé de session rendue par Pronote, chiffrée en AES-256-GCM avec la variable serveur `SCHOOL_TOKEN_KEY`. Il la renouvelle à chaque synchro.
  - Sans cette variable, la fonction n'apparaît pas (pas de faux bouton).
- **Sécurité :**
  - Table `school_connections` réservée au propriétaire (RLS + cas dans `test-rls.mjs`).
  - Le serveur n'appelle que des adresses https en `*.index-education.net`, redirections comprises, avec un délai et une taille bornés.
  - Seules les notes sont lues.
- **Notes :**
  - Elles sont rangées dans les matières existantes de même nom, sinon dans une nouvelle matière. Chaque matière et chaque note gardent leur identifiant Pronote (`external_id`), pour être mises à jour et non dupliquées.
  - Les notes tapées à la main ne sont jamais modifiées.
  - Une note disparue de Pronote est retirée, seulement si toute l'année a été lue.
  - Absences et dispenses sans valeur ne comptent pas. « Absent (0) » et « Non rendu (0) » comptent 0 (convention Revio).
  - Revio relit Pronote à l'ouverture de Mes notes, au plus toutes les 2 heures, et sur demande.
  - Déconnexion : au choix, garder ou effacer les notes récupérées.
- **Non vérifié, et bloquant pour l'activer en production :**
  - Sur le serveur de démonstration public (PRONOTE 2026.2.9), `pawnote` 1.6.2 ne lisait plus la page de connexion. C'est corrigé dans `guardedFetch`.
  - L'étape suivante (le « challenge ») échoue avec les identifiants de démonstration publics. Ces identifiants ont pu changer, ou le protocole 2026 a changé : impossible de trancher sans un vrai compte.
  - Le QR code n'a pas été testé avec un vrai compte.
  - Tant que ce n'est pas vérifié, `SCHOOL_TOKEN_KEY` n'est pas posée en production et la fonction reste invisible.
- **Points juridiques à faire valider :**
  - Conditions d'utilisation d'Index Education ;
  - RGPD pour des comptes de mineurs ;
  - hébergement de Vercel aux États-Unis pour l'appel à Pronote.

### D-111 — Synchroniser ses notes depuis École Directe (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Choix :** comme Pronote (D-110), la même table `school_connections` (une connexion par personne et par service), les
  mêmes règles d'import (`planPronoteSync` avec `source: "ecoledirecte"`, identifiants `ecoledirecte:grade:<id>`) et la
  même carte. Écran `/notes/ecoledirecte`, bouton « Connecter École Directe » sur Mes notes.
- **Connexion :** École Directe n'a ni QR code ni jeton durable. L'élève tape son identifiant et son mot de passe ; si
  École Directe pose sa question de sécurité, Revio l'affiche (réponses en boutons) et garde la réponse.
- **Mot de passe gardé, chiffré (choix de Charles) :** pour relire les notes sans le redemander, l'identifiant, le mot
  de passe, la réponse à la question et le numéro du compte sont gardés chiffrés (AES-256-GCM, `SCHOOL_TOKEN_KEY`, comme
  D-110). Risque accepté : si cette clé et la base fuyaient ensemble, les mots de passe scolaires des élèves seraient
  exposés. La déconnexion efface la ligne.
- **Pas de nouvelle dépendance :** un petit client (`ecoledirecte-client.ts`) appelle seulement
  `https://api.ecoledirecte.com`, sans suivre de redirection, 15 s et 5 Mo au plus.
- **Vérifié le 28/12/2026 :** contre le vrai serveur, jusqu'à la réponse de connexion (cookie GTK puis code 505 pour un
  compte inexistant). **Non vérifié** (pas de compte) : la question de sécurité, la lecture des notes et les noms de
  champs, repris de la documentation communautaire de l'API. Il faut un test avec un vrai compte d'élève avant de poser
  `SCHOOL_TOKEN_KEY` en production.
- **Notes :** « Abs », « Disp », lettres et notes « non significatives » ne comptent pas (convention Revio).
- **Points juridiques à faire valider :** conditions d'utilisation d'Aplim (éditeur d'École Directe), RGPD pour la
  conservation chiffrée de mots de passe de mineurs.

### D-112 — Synchro programmée des notes, application fermée (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Choix :** une tâche programmée de Supabase (`pg_cron` + `pg_net`, gratuite) appelle toutes les heures la route
  `POST /api/cron/school-sync`, protégée par `CRON_SECRET` (comparaison à temps constant). Mise en place :
  `docs/SYNC.md`. Écartés : Vercel Cron (une fois par jour sur l'offre gratuite) et GitHub Actions (toucher la CI).
- **Clé secrète Supabase (choix de Charles) :** l'élève n'est pas connecté quand la tâche tourne, donc la route utilise
  `SUPABASE_SECRET_KEY`, qui passe outre les RLS. Revio n'en avait aucune jusqu'ici (voir la décision sur la
  suppression de compte). Garde-fous :
  - `src/lib/supabase/admin.ts` (`server-only`), utilisé par cette seule route ;
  - chaque requête de la synchro nomme `user_id` (`applyPronoteGrades`, `syncLink`), même avec la session de l'élève ;
  - les comptes à relire sont pris par la fonction SQL `claim_school_syncs`, exécutable seulement par `service_role`
    (cas dans `test-rls.mjs`) ;
  - la route ne renvoie que des nombres.
  - Risque accepté : une fuite de cette clé donnerait accès à toute la base.
- **Pas de verrouillage de compte :** un refus des identifiants marque le lien `needs_relink`, et il n'est plus relu
  automatiquement jusqu'à la reconnexion. `sync_claimed_at` évite que deux exécutions se connectent en même temps avec
  le même jeton Pronote.
- **Capacité :** 24 comptes par exécution, 4 à la fois, 45 s au plus ; le reste passe à l'heure suivante.
- **Non vérifié :** la tâche `pg_cron` réelle et l'appel depuis Supabase vers Vercel (testé seulement avec le faux
  serveur), et toujours la connexion à de vrais comptes Pronote / École Directe (D-110, D-111).

### D-113 — La base Supabase se met à jour à chaque fusion (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Constat :** les fusions déployaient le code sur Vercel, mais les migrations n'arrivaient sur la base que si
  quelqu'un lançait `supabase db push`. La photo de fin de séance (D-109) affichait donc « pas disponibles » en
  production.
- **Choix :** un workflow GitHub Actions séparé, `.github/workflows/db-migrations.yml`, lance `supabase db push`
  après chaque fusion dans `main` qui touche `supabase/migrations/**`, et à la demande (rattrapage). Il rejoue
  d'abord les migrations et les RLS sur PGlite, puis affiche un `--dry-run`. Gratuit (minutes Actions du dépôt).
  Mise en place : `docs/MIGRATIONS.md`.
- **Secrets :** `SUPABASE_ACCESS_TOKEN` et `SUPABASE_PROJECT_REF` (obligatoires), `SUPABASE_DB_PASSWORD`
  (facultatif), seulement dans les secrets GitHub. Sans eux, le workflow ne fait rien et reste vert.
- **La CI existante n'est pas modifiée** : ce workflow ne tourne jamais sur une PR.
- **Risque accepté :** une migration fusionnée part en production sans geste humain. La relecture de la PR et
  `npm run test:db` sont les garde-fous ; une migration ratée se corrige par une nouvelle migration.

### D-114 — Accueil public : moins de couleurs, plus d'animations (Charles, avec l'accord des deux fondateurs, 28/12/2026)

- **Demande de Charles :** la page d'accueil publique (`/`) avec un peu moins de couleurs et beaucoup plus d'animations.
- **Couleurs :** une seule teinte, le violet, plus le blanc. Le citron est réservé à l'XP et aux boutons d'appel ; le
  rose, le bleu et l'orange disparaissent des pages publiques (titres, cartes, tuiles, barre de lecture, FAQ). Les
  tuiles de matières passent par `calm-hue.ts`, propre au site public : l'application garde ses quatre teintes (D-94).
- **Animations ajoutées :** le titre du hero mot par mot, des halos violets qui dérivent
  derrière la page, une seconde bande de matières en sens inverse, le soulignement des titres de section, les barres
  du graphique qui poussent, la FAQ en cascade, une lumière qui tourne autour de l'appel final, une pulsation sur le
  bouton « Rejoindre la bêta ».
- **Garde-fous inchangés (D-106) :** tout ce qui boucle s'arrête avec le bouton de pause (WCAG 2.2.2) ; avec
  « réduire les animations », rien ne bouge et rien n'est caché. Uniquement du CSS et un `IntersectionObserver` déjà
  présent : aucune librairie ajoutée.

### D-115 — Un dégradé par carte (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** remplacer le violet → magenta qui revenait sur toutes les grandes cartes par un dégradé propre
  à chaque carte, pour les reconnaître d'un coup d'œil.
- **Attribution :** moyenne générale en violet nuit, « Et si j'avais… » en bleu océan, examens à venir en corail, binôme
  en framboise, carte « Réviser » en vert forêt (bouton blanc, le citron s'y lit mal), bilan de séance en lagon. Jetons
  `--revio-card-*` et `--revio-exam-gradient` dans `globals.css`.
- **Lisibilité :** chaque dégradé commence assez foncé pour du petit texte blanc (4,5:1 au point le plus clair).
- **Hors champ :** les boutons et petits éléments en `--revio-cta-gradient` restent violet → magenta ; le corail
  s'applique aussi aux autres usages de `--revio-exam-gradient` (fiches, duel, podium).

### D-116 — Ranger sa forêt en glissant les arbres (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** pouvoir déplacer et organiser sa forêt comme on veut, en glissant les arbres.
- **Fonctionnement (simplifié à la demande de Charles) :** sur « Ma forêt », on appuie sur un arbre avec le doigt ou la
  souris et on le glisse ; la place est enregistrée quand on le lâche. Aucun bouton ni mode à ouvrir. Un appui sans
  glisser affiche toujours les détails de l'arbre. La carte de « Réviser » montre la même disposition, sans glisser.
- **Limites assumées :** pas d'alternative sans glissement ni au clavier (la liste « Voir la liste de mes arbres » garde
  toutes les informations) ; pas de bouton pour rendre sa place automatique à un arbre. Sur téléphone, un défilement
  qui commence sur un arbre déplace l'arbre au lieu de faire défiler la page.
- **Données :** nouvelle table `forest_spots` (une ligne par arbre déplacé : séance, x, y dans les unités de la scène,
  360 de large). Pas de ligne = place automatique (`spotFor`). RLS : propriétaire seulement, et seulement sur une séance
  à soi ; supprimée avec la séance ou le compte. Aucune XP en jeu. Migration `20270102100000_forest_spots.sql`, à pousser
  sur Supabase. Sans elle, la forêt s'affiche comme avant, mais déplacer un arbre affiche une erreur.
- **Profondeur :** un arbre posé plus bas (au premier plan) grandit un peu, comme dans la disposition automatique.

### D-117 — Profondeur de champ dans la forêt (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** pouvoir déplacer un arbre aussi dans la profondeur de la scène.
- **Changement :** on peut maintenant glisser un arbre jusque sur les collines, au fond. Avant, il ne pouvait pas aller
  plus loin qu'un peu sous l'horizon. Sa taille suit la profondeur en continu : 40 % au fond, taille habituelle au
  premier rang de la prairie, jusqu'à 130 % au premier plan. Avant, la taille ne variait qu'entre 94 % et 118 %.
  L'ordre de dessin suit toujours la profondeur (un arbre devant cache celui de derrière).
- **Toucher :** la zone qu'on touche rétrécit moins que l'arbre, pour qu'un arbre du fond reste facile à attraper.
- **Données :** aucune nouvelle migration ; `forest_spots` (D-116) garde x et y.

### D-118 — Réviser en mode zen, soirée organisée et priorités (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** l'écran « Réviser » choisi sur les maquettes (G zen plein écran + petit carré de matières,
  une petite ligne « Rejoindre », « Ma soirée organisée » D, les conseils Revio en priorités n° 3).
- **Lancer une séance :** une grande carte vert nuit. La durée est un grand chiffre qu'on fait défiler vers le haut ou le
  bas (25, 30, 45, 60, 90 min ou Libre ; 45 par défaut), un appui sur un chiffre le choisit aussi. La matière est dans un
  petit carré de 136 px (88 px au départ, agrandi deux fois à la demande de Charles) en haut à droite, qu'on fait glisser sur le côté (ou ses flèches) ; la matière suggérée vient en
  premier et est choisie, « Libre » (sans matière) en dernier. Un seul bouton rond ▶. « Options » garde l'état du partage
  et la règle d'arrêt. 30 min est une nouvelle durée (arbuste, comme 25).
- **Rejoindre :** une seule ligne, au-dessus, seulement si un ami est dans une séance partagée qui accepte d'être
  rejointe (`getLiveFriends`, `canJoin`), avec « Rejoindre » (`joinSession`). Jamais de matière affichée (D-16).
- **Ma soirée organisée :** Revio propose 30 min, 55 min (par défaut) ou 1 h 15 : la matière la plus urgente 25 min,
  une pause de 5 min, une autre matière 20 min (puis, pour 1 h 15, une pause et une troisième 15 min), et un récap flash
  de 5 min sur la première. « Lancer ma soirée » démarre la première étape (une séance planifiée normale). À la fin de
  chaque étape, son bilan propose la pause (compte à rebours de 5 min, qu'on peut passer) puis l'étape suivante.
  Convention Revio, pas une méthode officielle.
- **Où est gardée la soirée :** dans l'onglet du navigateur seulement (`sessionStorage`), oubliée après 4 h ; rien de
  plus n'est envoyé au serveur ni stocké en base. Changer d'appareil ou fermer l'onglet perd la suite de la soirée
  (les séances faites restent). Le plan n'est pas modifiable bloc par bloc : seule la durée de la soirée se choisit.
- **Priorités :** toutes les matières, de la plus urgente à la moins urgente. « 🔥 urgent » si examen dans 2 jours ou
  2 pts ou plus sous l'objectif, « bientôt » s'il manque quelque chose, sans note ou examen dans 7 jours, « ✓ ok »
  sinon ; une jauge relative à la matière la plus urgente. Même calcul de poids que les conseils (D-84). Convention
  Revio. Les conseils des 3 jours (D-84, D-104) restent, repliés sous « Conseils des 3 prochains jours ».
- **Données :** aucune migration.

### D-119 — Réviser allégé (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** Réviser prend trop de place.
- **Conseils des 3 prochains jours** (D-84, D-104) : retirés de Réviser. Le bouton « Lancer » d'un conseil (D-100)
  disparaît avec eux.
- **Ma soirée organisée** (D-118) : ce n'est plus qu'une proposition. On voit un bouton « Générer ma soirée de révision
  organisée » ; un appui affiche la soirée (durée, étapes, « Lancer ma soirée »), une croix la referme.
- **Priorités** : seules les matières qui ne sont pas « ✓ ok » sont listées. Si toutes le sont, une phrase le dit.
  La soirée organisée, elle, se construit toujours à partir de toutes les matières.
- **Durées :** 15 min s'ajoute (une pousse à la fin). La phrase « minutes · glisse pour changer » est retirée.
- **Molette plus fluide :** la taille et l'opacité de chaque chiffre suivent le doigt image par image, sans passer par
  un nouveau rendu ni une transition CSS ; la durée choisie change seulement quand le défilement s'arrête.

### D-120 — Molette des durées encore plus fluide (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** le défilement de « Combien de temps ? » est encore un peu saccadé.
- **Cause :** une fois le doigt levé, la durée choisie relançait un défilement automatique vers ce chiffre, qui pouvait
  se battre avec l'élan du doigt.
- **Changement :** une durée choisie en faisant défiler ne relance plus jamais de défilement. Le choix attend la vraie
  fin du défilement (`scrollend` quand le navigateur l'a, sinon 150 ms sans mouvement). Seul un appui sur un chiffre fait
  défiler jusqu'à lui.
- **Effet tambour :** chaque chiffre rétrécit, s'efface et s'incline selon sa distance au centre, sur une courbe douce
  sans à-coup, recalculé à chaque image du défilement. Le carré des matières profite du même réglage.

### D-121 — Réviser en « Forêt marine » (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** des couleurs accordées sur toute la page Réviser. Sur les maquettes, il a choisi la teinte
  A/D 1 « Forêt marine » (entre le camaïeu forêt et l'océan) et, pour les priorités, la version « Menthe ».
- **Carte de séance :** dégradé `#14806b → #0b4c46 → #062725`. Le bouton ▶, les points et les contours de focus sont en
  citron doux `#aef368`.
- **Ligne « Rejoindre » :** vert d'eau `#d9f0e9`, bouton `#137c58`.
- **Ma soirée organisée** (bouton « Générer », la carte ouverte et l'étape suivante sur le bilan) : dégradé
  `#1b9f7a → #0d6150 → #0b4c46`, avec le citron doux.
- **Conseils Revio · Priorités :** carte menthe `#e3f2ed`, chaque matière sur une pastille blanche. Seul « urgent »
  reste chaud (corail doux `#f07b55`) pour ressortir ; « bientôt » est en vert marin. Il y a aussi une version sombre.
- **Non changé :** le fond de page commun à l'app, la forêt et le reste de l'application.

### D-122 — « Ma forêt » quitte Réviser pour l'onglet Forêt (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** enlever « Ma forêt » de Réviser et le mettre dans Forêt, à la place de l'ancienne carte
  « Ma forêt » (la prairie de la maquette, D-94). « Mon jardin cette semaine » passe en haut de Forêt.
- **Réviser :** ne lit plus la forêt ni le niveau. La page commence plus vite et s'arrête aux priorités, puis aux
  séances récentes.
- **Forêt :** dans l'ordre, « Mon jardin cette semaine », « Planter un nouvel arbre », « Ma forêt » (niveau, XP,
  chiffres, puis la forêt où l'on déplace ses arbres, D-116/D-117) et la liste des arbres. Le titre de la page devient
  « Forêt », comme l'onglet. Un compte sans arbre voit la même page, avec sa clairière vide.
- **Supprimé :** `forest-meadow.tsx` (la carte prairie avec la jauge de la semaine). Cette jauge reste dans « Mon
  jardin ».

### D-123 — Nouveau design de « Ma forêt » (Charles, avec l'accord des deux fondateurs, 29/12/2026)

- **Demande de Charles :** « Ma forêt », dans l'onglet Forêt, avec un nouveau design.
- **Une seule carte « Forêt marine »** (même dégradé que la carte de séance, D-121) :
  1. la forêt en grand en haut, encadrée (on y déplace toujours ses arbres, D-116/D-117, avec la consigne « Appuie sur
     un arbre et glisse-le ») ;
  2. le niveau dans un anneau citron qui se remplit avec la progression, l'XP, une barre vert marin → citron, et
     « Dans ce niveau / Avant … » ;
  3. quatre pastilles : 🌳 arbres plantés, 🔥 série, ⏱️ temps révisé, ✅ séances.
- **Inchangé :** la carte de niveau du profil (`LevelCard`) garde son style violet. Les données et les calculs ne
  changent pas.

### D-124 — « Ma forêt » en haut de l'onglet Forêt (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** « Ma forêt » tout en haut de Forêt, « Mon jardin cette semaine » en dessous.
- **Ordre de la page :** « Ma forêt » (D-123), « Mon jardin cette semaine », « Planter un nouvel arbre », la liste des
  arbres. Remplace l'ordre de D-122.

### D-125 — Le fil d'activité garde les publications 24 heures (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** le fil ne doit pas être permanent. Chaque publication reste 24 heures, puis laisse la place
  aux nouvelles.
- **Règle (convention Revio) :** le fil montre les publications des 24 dernières heures, en fenêtre glissante. Une
  séance publiée à 18 h reste jusqu'au lendemain 18 h. Règle pure dans `social/domain/feed-window.ts` (testée), appliquée
  par `getFeed` côté serveur. Sur demande de Charles, l'écran ne l'annonce pas.
- **Rien n'est supprimé :** la publication sort seulement du fil. L'XP, la série, les statistiques et la forêt ne
  dépendent pas d'elle. Les photos de fin de séance étaient déjà effacées au bout de 24 h (D-109).
- **Pas de migration :** la règle marche en prod tout de suite. Elle n'est pas encore imposée par la base (règles
  d'accès) : une future migration pourra l'ajouter, ou effacer les vieilles publications, si on le souhaite.
- **Test :** `e2e/social-feed-24h.spec.ts`, avec un crochet de test du faux serveur (`/__test/age-posts`) qui vieillit
  les publications.

### D-126 — Une seule palette « Forêt marine » pour toute l'app (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », en commençant par une seule couleur pour toute l'app.
- **Palette :** vert marin `#137c58` (boutons, liens), foncé `#0b4c46` / `#0a3734` (textes, barre du bas), citron doux
  `#aef368` (récompenses, action principale), menthe `#e3f2ed` / `#e9f6f1` (fonds doux). Le **corail** (`#f07b55`,
  texte `#9b3412` ou `#b8431c`) est réservé à « urgent », à la série 🔥 et aux notes sous 10.
- **Comment :** les variables de thème de `globals.css` gardent leurs noms (`--revio-primary`, `--revio-lime`…) mais
  prennent les nouvelles valeurs, en clair comme en sombre. Les couleurs violettes, bleues et roses codées en dur dans
  les composants sont converties vers leur équivalent vert marin. La landing suit aussi.
- **Non changé :** le ciel et les fleurs de la forêt (aube, nuit, cerisiers), les confettis, l'orange corail des
  examens, et les couleurs que l'élève choisit pour ses matières.
- **Contrastes vérifiés :** blanc sur `#137c58` 5,2:1 ; `#0d6150` sur blanc 7,4:1 ; `#3e6965` sur menthe 5,5:1 ;
  `#0a3734` sur citron 9,8:1 ; textes clairs du thème sombre ≥ 7,9:1. Les tuiles de matières et les couleurs de notes
  ont un test de contraste (4,5:1).

### D-127 — Onglet « Aujourd'hui » : une seule chose à faire maintenant (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », écran 2.
- **Barre du bas à 5 onglets :** Aujourd'hui · Notes · **Réviser** (au centre) · Forêt · Amis. L'app s'ouvre sur
  `/accueil` (« Aujourd'hui ») au lieu de Notes (remplace D-90 sur ce point). Sous 360 px, l'onglet s'affiche « Auj. »
  (le nom lu reste « Aujourd'hui »).
- **Contenu :** salut et série 🔥 ; la carte « Ta prochaine action » (matière, durée, raison) avec un bouton citron
  « Lancer maintenant » qui démarre la séance et ouvre Réviser ; l'objectif du jour ; un ami qui révise (Rejoindre) ;
  la forêt. Si une séance tourne, la carte propose de la reprendre.
- **Règle (convention Revio, affichée) :** la première matière « urgente » des priorités (D-118) en 25 min, sinon
  la première « bientôt » en 20 min, sinon une séance libre de 15 min. Règle pure dans
  `planning/domain/today.ts` (testée).
- **Nouveau compte :** une carte « Commence ici : ton objectif et tes matières » mène à Notes.
- **Tests :** `today.test.ts`, `e2e/today.spec.ts` ; les tests qui attendaient Notes après connexion attendent
  maintenant `/accueil`.

### D-128 — Séance plein écran et bilan « Revio idéal » (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », écrans 3 et 4.
- **Séance plein écran :** la matière en haut (« Révision libre » sans matière), le grand minuteur et « sur 25:00 », un
  anneau citron autour de l'arbre qui se remplit avec le temps prévu, une phrase sur l'arbre (« Ton arbre a presque fini
  de pousser »), et « Tom révise avec toi 👊 » quand des amis révisent au même moment (liste lue à l'ouverture de la
  page). Pause et Terminer / Arrêter ne changent pas.
- **Pas de faux enjeu :** la maquette disait « Quitte l'appli et il fane 🥀 ». Revio ne pénalise pas le départ de
  l'appli (D-68) : la phrase n'est pas reprise.
- **Bilan :** une carte « Arbre planté ! » (ou « Bien joué ! » / « Séance enregistrée »), les pastilles +XP et 🔥, le
  jour validé et l'objectif du jour, l'arbre, la barre de niveau « Plus que N XP avant … ». Puis l'étape suivante : le
  bloc suivant de la soirée organisée (D-118), sinon une carte « Ensuite » (même règle qu'« Aujourd'hui », D-127, sans
  reproposer la matière qui vient d'être faite s'il en reste une autre) avec « Lancer maintenant » et « Arrêter pour ce
  soir ». La photo (D-109) reste en dessous. Le bloc « Bientôt dans le bilan » est retiré.
- **Tests :** `focus/domain/companions.test.ts`, `e2e/session-ideal.spec.ts`.

### D-129 — Notes et Amis « Revio idéal » : statut par matière, classement au temps (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », écrans 5 et 6.
- **Notes :** chaque tuile et chaque ligne de matière porte une pastille « 🔥 urgent », « bientôt » ou « ✓ ok », la
  même règle que les priorités (D-118, convention Revio). Le bandeau de moyenne (avec la mention « Convention Revio »)
  et « Et si j'avais… » existaient déjà.
- **Amis :** le duo à deux reste en tête (D-93). Sous le fil, une carte « Classement de la semaine » range les amis
  au **temps** des séances partagées sur les 7 derniers jours, jamais aux notes ni à l'XP. Ne figurent que les
  personnes du classement hebdomadaire (`weekly_leaderboard()`, qui écarte ceux qui l'ont quitté) ; si on l'a
  quitté soi-même, la carte n'apparaît pas. Les minutes viennent des publications `posts` lisibles par l'appelant
  (RLS : les siennes et celles de ses amis). Pas de migration. Le classement XP reste dans « Plus ».
- **Tests :** `social/domain/time-ranking.test.ts`, `e2e/notes-friends-ideal.spec.ts`.

### D-130 — Première visite en 3 écrans, sur « Aujourd'hui » (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », écran 1.
- **Ordre :** 1. les matières (grandes tuiles avec emoji, ou Pronote / un relevé / une autre matière), avec la phrase
  « Ensuite : ta première séance de 10 min plante ton premier arbre 🌱 » ; 2. l'objectif de moyenne (facultatif) ; 3. « Lancer ma première séance · 10 min », qui démarre vraiment une séance de 10 min (une « Pousse »), ou « Plus
  tard ». Aucune question personnelle dans ces trois écrans.
- **Où :** sur « Aujourd'hui » tant qu'il n'y a aucune matière (à la place de « Ta prochaine action »), et toujours
  sur Notes. La carte « Commence ici » est retirée.
- **Détail :** l'objectif est enregistré au dernier écran (l'enregistrer recharge la page, ce qui fermait la
  première visite trop tôt).
- **Non changé :** les questions facultatives d'après l'inscription (établissement, année, genre, avec « Plus tard »)
  restent, comme demandé plus tôt ; elles restent modifiables dans Profil > Mes informations.
- **Tests :** `e2e/today.spec.ts`, `e2e/notes.spec.ts`, `e2e/first-run.spec.ts`, `e2e/academic.spec.ts`.

### D-131 — Rappel quotidien par notification web (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** construire la maquette « Revio idéal », écran 6 : « rappels : notifications web gratuites,
  1 par jour max ».
- **Règle :** au plus une notification par jour, à l'heure choisie (16 h à 21 h, 18 h par défaut), et seulement si
  aucune séance n'est terminée ce jour-là dans le fuseau de l'élève. Le texte parle de la série ou de l'arbre, jamais
  des notes. Désactivé par défaut ; l'élève l'active dans Profil > Rappel quotidien (Aujourd'hui le propose par un lien).
- **Données :** deux tables propriétaire seul (`daily_reminders`, `push_subscriptions`), ajoutées au test RLS. L'élève ne
  peut pas écrire `last_sent_on` (seule la route programmée le fait). Rien de personnel n'est envoyé au service de
  notification en dehors du message.
- **Envoi :** route `POST /api/cron/reminders` protégée par `CRON_SECRET`, appelée toutes les heures par `pg_cron`
  (docs/REMINDERS.md), comme la synchro Pronote (D-112).
- **Librairie ajoutée :** `web-push` (gratuite, MPL-2.0), pour signer les notifications (VAPID). Aucune dépense.
- **Secrets :** la clé privée VAPID va seulement dans Vercel. Sans les clés, le réglage affiche « Pas encore
  disponible » et Aujourd'hui ne propose rien.
- **Non vérifié :** l'envoi réel vers un navigateur (les tests simulent le navigateur ; l'envoi SQL est testé sur
  PGlite).
- **Tests :** `scripts/test-rls.mjs`, `src/modules/profile/domain/reminders.test.ts`, `e2e/reminders.spec.ts`.

### D-132 — Passe de finition : Aujourd'hui (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Demande de Charles :** appliquer l'avant / après « Aujourd'hui » de la passe de finition, tel quel.
- **Carte principale :** l'emoji de la matière, la raison qui commence par une majuscule, « 🔥 urgent » en corail quand la
  matière est urgente. « Ou génère ta soirée de révision » devient « Autre chose », qui ouvre Réviser.
- **Objectif du jour :** la série y est affichée (« 🔥 N jours · … ») ; la pastille de série à côté du bonjour est retirée.
- **Raccourcis :** la forêt et le rappel tiennent dans une seule carte en deux lignes.
- **Convention :** une seule phrase en bas, « Choix de la prochaine action : convention Revio, pas une règle de ton
  établissement ».
- **Non changé :** les liens légaux en bas de page (communs à toutes les pages, à décider à part), la ligne « Rejoindre ».

### D-133 — Notes : passe de finition (2026-12-30)

- Bandeau : la moyenne, une barre vers l'objectif, l'écart et la prochaine mention ; plus de pastille citron. Sans note :
  « Pas encore de note ». Un lien « Modifier / Choisir mon objectif » ouvre le volet de l'objectif.
- Matières : jusqu'à cinq tuiles, puis une tuile « + Matière ». Au-delà de cinq, la liste qui se déplie reste.
- Un seul bouton citron « Ajouter des notes » qui déplie les choix : Pronote, École Directe (s'ils sont disponibles),
  relevé, à la main, nouvelle matière.
- « Et si j'avais… » reste ouvert sur la page, tel quel (demande de Charles).
- Examens et objectif en deux lignes d'une même carte ; une seule mention de la convention Revio, en bas de page.

### D-134 — Forêt : passe de finition (2026-12-30)

- La scène reste telle quelle (décor, déplacement des arbres, ciel selon l'heure). Plus de titre « Ma forêt » visible
  au-dessus (l'onglet s'appelle déjà Forêt ; le titre reste pour les lecteurs d'écran).
- Trois chiffres sur une ligne : arbres, série (corail), temps révisé. Le niveau et l'XP ne sont plus sur Forêt : ils
  restent dans Profil.
- La semaine et le prochain arbre rare dans une seule carte « Cette semaine ».
- Sans arbre, le bouton « Planter mon premier arbre · 10 min » lance tout de suite une séance de 10 min ; ensuite,
  « Planter un nouvel arbre » ouvre Réviser.

### D-135 — Amis : passe de finition (2026-12-30)

- Sans ami (ni groupe) : un seul accueil « Révise avec un ami » avec « Inviter un ami », la recherche « Il a déjà
  Revio ? », le fil d'activité visible (vide) et une ligne sur ce qui s'ouvre au premier ami. Les onglets Amis / Groupes,
  la recherche d'en-tête et « Plus » reviennent dès le premier ami ; les groupes restent à `/social?onglet=groupes`.
- Avec des amis : tout en haut, une petite icône par ami en train de réviser (anneau vivant). Toucher l'icône d'un ami
  qui l'accepte le rejoint (pastille ▶). Puis le binôme, puis le fil d'activité, remonté juste après le binôme.
- Le reste est inchangé : classement de la semaine, demandes, mes amis, ajouter un ami, notifications, « Plus ».

### D-136 — Profil : passe de finition (2026-12-30)

- Une seule carte en haut : initiales, pseudo, niveau, barre d'XP vers le niveau suivant et série. Le niveau et l'XP ne
  sont affichés qu'ici (ils ont quitté Forêt, D-134).
- Trois liens : Trophées, Statistiques, Tous les niveaux. La carte et le lien « Ma forêt » disparaissent (la forêt a son
  onglet), ainsi que la carte vide « Ta progression démarre » (la barre à 0 le dit).
- Trois volets au lieu de sept : Mon compte ; Préférences (rappel, partage et séances, animations, mes informations) ;
  Confidentialité (mes données, informations légales). L'e-mail n'est plus affiché en clair sur la ligne, seulement
  dans le volet.
- Aucun réglage n'est supprimé, seulement regroupé : chaque adresse `/profil#…` (rappel, reglages, mes-informations,
  ecole, apparence, mes-donnees, informations-legales, niveaux) ouvre toujours son volet.

### D-137 — Revio sur l'écran d'accueil (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Pourquoi :** sur iPhone, les notifications web (le rappel quotidien, D-131) n'arrivent qu'à une appli ajoutée à
  l'écran d'accueil. Et ouverte depuis l'écran d'accueil, Revio s'affiche en plein écran, comme une appli.
- **Manifeste** (`src/app/manifest.ts`) : nom Revio, ouverture sur Aujourd'hui, plein écran, couleurs de l'appli.
  **Icônes** dessinées au build (`icon.tsx`, `apple-icon.tsx`) : le « R » dans un anneau citron sur le vert de
  l'appli, plus une version masquable pour Android. Aucun fichier image, aucun service tiers, aucune dépense.
- **Invitation :** une ligne « Revio sur ton écran d'accueil » dans les raccourcis d'Aujourd'hui, dès la première
  séance terminée. Sur Android, elle ouvre la fenêtre d'installation du navigateur ; sur iPhone, elle montre les deux
  gestes du menu Partager ; sur un autre navigateur d'iPhone, elle dit d'ouvrir Safari. Une croix la retire (retenu
  sur l'appareil). Rien n'apparaît si Revio est déjà installée ou si l'appareil ne le permet pas. Profil › Préférences
  garde l'explication en permanence (`/profil#installer`).
- **Pas de mode hors ligne** : le service worker ne garde toujours rien sur l'appareil.
- **Non vérifié :** l'installation sur un vrai iPhone et un vrai Android (les tests simulent le navigateur).

### D-138 — Passe 2 de finition : bas de page, Aujourd'hui, Notes, Forêt (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Bas de page :** dans l'appli connectée, plus de bande avec les liens légaux. La page finit sur son fond, comme une
  appli ; l'espace sous la barre du bas est porté par la coque (`shell-frame.tsx`). Les pages légales restent dans
  Profil › Confidentialité, sur les pages publiques et à l'inscription.
- **Aujourd'hui :** « Objectif du jour » n'est plus écrit deux fois (« 🔥 1 jour de série · objectif atteint 🎉 »).
  Le titre « Objectif du jour » est gardé, plutôt que « Aujourd'hui » de la maquette, qui aurait répété le titre de la page.
  La ligne d'installation tient sur une ligne, avec un trait entre la flèche et la croix.
- **Notes :** quand l'écart à l'objectif et la prochaine mention tombent sur le même chiffre, une seule phrase
  (`goalLine`). Une tuile ne demande plus une note au-dessus de 17 : elle dit « pas à pas » (`STEP_BY_STEP_ABOVE`,
  convention Revio).
- **Forêt :** « Cerisier rare dans 2 jours, si tu révises au moins 10 min chaque jour ».

### D-139 — Passe 2 de finition : Amis allégé (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Haut de page :** plus de « Aucun ami en ligne » ni de « Aucun ami ne révise en ce moment ». Les icônes des amis qui
  révisent n'apparaissent que s'il y en a. Les notifications deviennent une cloche à côté des onglets, avec le nombre
  de non lues ; la carte Notifications du bas disparaît.
- **Binôme :** sans illustration, une phrase. Avec un seul ami possible, un bouton « Proposer à @… » remplace la liste.
  La phrase sur ce que chacun voit reste.
- **Fil :** ta propre séance sans photo devient une petite carte (durée, XP, bravos, réactions, petit bouton photo avec
  la consigne « Amis seulement, 24 h. Évite ton visage. »). Les séances des amis et les tiennes avec photo gardent la
  grande carte.
- **Ordre :** amis qui révisent, binôme, fil, classement, demandes reçues, « Mes amis » (qui contient maintenant
  « Ajouter un ami » et « Inviter un ami »), puis « Plus ». La page passe d'environ 6 à 4 écrans avec un ami.

### D-140 — Une séance qui tient avec le téléphone verrouillé (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Le temps :** il était déjà calculé sur l'horloge du serveur (D-19). Écran éteint ou appli fermée, la séance
  continue ; au retour, le chrono est juste.
- **Pour les amis :** un écran éteint coupe le signal de présence. Une séance partagée **avec une durée prévue**, pas en
  pause, reste donc « en révision » jusqu'à sa fin prévue plus 2 minutes (`social/domain/live.ts`, convention Revio).
  Rejoindre demande toujours l'écran allumé : le bouton n'est pas proposé pour un téléphone verrouillé. Le chrono libre
  garde la règle des 3 minutes.
- **Au retour :** le message ne fait plus de reproche, le navigateur ne distingue pas un écran éteint d'une autre
  appli : « Te revoilà ! Ta séance a continué pendant 12 min. »
- **La fin prévue :** une vibration là où le téléphone le permet, le bouton « Terminer » en citron. Si Revio est en
  arrière-plan et que les notifications sont déjà permises (rappel du jour), une notification « C'est l'heure ! » qui
  rouvre la séance. Rien n'est demandé de plus, rien n'est envoyé.
- **Limite connue :** un iPhone verrouillé gèle la page ; la notification de fin n'arrive alors pas. La seule façon
  fiable serait un envoi depuis le serveur à l'heure de fin (tâche programmée chaque minute), non fait ici.
- **Non vérifié :** sur un vrai téléphone (les tests simulent l'écran éteint et les notifications).

### D-141 — Trophées lisibles, Examens sans doublon (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Trophées :** la progression des trophées en heures s'affiche en heures (« 0,5 h / 10 h », arrondi vers le bas), plus
  en secondes (« 1800 / 36000 ») ; les nombres prennent l'espace des milliers (« 5 000 »). « streak » devient « série »
  dans les descriptions (nouvelle migration `achievement_series_copy`, même catalogue, mêmes cibles). La galerie passe
  en deux colonnes sur téléphone.
- **Mention retirée :** la fenêtre d'un trophée disait « Données d'exemple : le catalogue et l'attribution viendront du
  serveur ». C'était faux depuis S-18 (les trophées viennent de `my_achievements()`), elle est supprimée.
- **Examens à venir :** sans examen, le sous-titre ne répète plus « Aucun examen à venir » déjà écrit dans la carte.

### D-142 — Une séance trop courte le dit avant de finir (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Le problème :** une séance au chrono libre arrêtée avant 5 minutes est enregistrée mais ne rapporte rien : ni XP,
  ni publication, donc ni photo, ni animation (`_finish_study_session_credit`, `below`). Rien ne le disait avant
  d'appuyer sur « Terminer » : la séance semblait se terminer « sans rien », au hasard.
- **Pendant la séance :** sous la barre de l'arbre, « Encore 3 min pour gagner de l'XP et publier ta séance ».
- **« Terminer » avant 5 minutes :** une question à la place des boutons, comme pour l'arrêt d'une séance prévue (D-66) :
  « Moins de 5 min : pas d'XP, pas d'arbre et rien n'est publié. Ta séance sera quand même enregistrée. »
  « Continuer » (le choix sûr, en premier) ou « Terminer quand même ». Le bilan rappelle ensuite la règle.
- **Arrêt d'une séance prévue refusé par la base :** un message « Séance arrêtée avant la fin prévue : pas d'arbre ni
  d'XP cette fois » au lieu d'un retour silencieux à l'écran de départ.
- **Rappel des seuils (inchangés) :** XP et publication à partir de 5 min, arbre à partir de 10 min.
- **Tests :** `e2e/short-session.spec.ts`. Les tests qui avancent l'horloge du faux serveur puis terminent passent par
  `finishSession()` (`e2e/support/focus.ts`), car l'écran ne voit pas l'horloge avancer.

### D-143 — Amis sur ordinateur : le fil à gauche, le reste à côté (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- **Avant :** sur ordinateur, le fil d'activité restait une colonne étroite au centre (`max-w-xl`) alors que les autres
  cartes prenaient toute la largeur.
- **Maintenant (à partir de 1024 px) :** deux colonnes. À gauche, le fil, qui prend la largeur restante. À droite
  (22rem), le classement de la semaine, les demandes, « Mes amis » avec « Ajouter un ami », puis « Plus ». Une grille de
  publications deux par deux a été essayée puis écartée : les publications n'ont pas la même hauteur (la sienne sans
  photo est compacte), les colonnes devenaient bancales.
- **Sur téléphone :** rien ne change (une colonne, le fil d'abord). La liste d'amis repasse sur une colonne dans la
  colonne de droite.

### D-144 — Réglages alignés à gauche (Charles, avec l'accord des deux fondateurs, 30/12/2026)

- Dans Profil › Préférences, les cases « Partage avec tes amis », les interrupteurs « Réduire les animations » et
  « Célébrations », la question « Sexe (facultatif) » et les boutons « Enregistrer » (école, mes informations) étaient
  centrés alors que tout le reste du formulaire est aligné à gauche. Ils sont alignés à gauche ; le titre « Sexe » a la
  taille des autres libellés.
- `ChoiceGrid` gagne `align="start"` pour les formulaires ; l'onboarding garde ses grandes tuiles centrées (par défaut).

### D-145 — Soirée organisée lisible en entier, « Modifier mon objectif » réparé, écart de la matière dans « Et si » (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- **Soirée organisée :** le conseil sous chaque étape (« Pause : lève-toi, bois de l'eau, pas d'écran. », « Récap
  flash : … ») était coupé. Une ligne trop longue défile maintenant doucement jusqu'au bout puis revient, avec une pause
  à chaque extrémité (`ScrollingLine`) ; une ligne courte ne bouge pas. Animations réduites : le texte passe à la ligne.
  La pastille de durée ne se coupe plus en deux.
- **« Modifier mon objectif » (bandeau de Mes notes) :** le lien ne faisait rien. Un lien Next vers `#target` change
  l'adresse sans l'événement `hashchange` qu'attend le volet « Mon objectif de moyenne ». Il ouvre maintenant le volet,
  y descend et met le curseur dans le champ, à chaque appui.
- **« Et si j'avais… » :** la case de la matière montre aussi l'écart en direct avec sa moyenne actuelle, comme la
  moyenne générale : « 15,0 (+0,5) », « 12,9 (−1,6) ». Rien n'est enregistré, convention Revio inchangée.
- **Tests :** `e2e/evening-goal-fixes.spec.ts`, `e2e/notes.spec.ts`.

### D-146 — « Ton binôme » en pastille, invitation reçue sur le téléphone (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- **Pastille :** la grande carte en tête de « Mes amis » devient une pastille à côté des onglets : « 🤝 Binôme »
  (pointillés) sans binôme, « 🤝 Invitation » (citron, point rouge) quand un ami te propose, « 🤝 En attente » après
  ta proposition, et l'initiale du binôme avec « 🔥 N j » quand il est actif. Touchée, elle ouvre une feuille en bas
  avec la même carte qu'avant (défi du jour, rejoindre, encourager, rendez-vous, proposer, accepter, arrêter).
- **Notification :** quand X propose, l'ami invité reçoit « X t'invite à être son binôme sur Revio » sur les
  navigateurs où il a activé les notifications (les mêmes que le rappel quotidien, D-131). La toucher ouvre
  `/social?binome=1`, feuille ouverte. Seule la clé secrète du serveur obtient les adresses
  (`claim_buddy_invite_push`, `service_role`), une fois par proposition et au plus une fois par jour pour la même paire
  (table `buddy_invite_pushes`, RLS : le proposeur lit les siennes, aucun client n'écrit). Un envoi raté ne fait
  jamais échouer la proposition.
- **Limite :** sans `SUPABASE_SECRET_KEY` et les clés VAPID dans Vercel, rien n'est envoyé (aucune erreur). Pas
  encore essayé sur un vrai téléphone.

### D-147 — Fil d'activité en style « élégant », sur le blanc de Revio (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- **Seulement le fil** : la section « Fil d'activité » de « Mes amis » prend un style épuré façon magazine
  (`tone="elegant"`), sur une carte blanche bordée de vert pâle, comme le reste de l'appli (et sombre en mode sombre).
  Un premier essai sur fond noir a été écarté par les fondateurs. L'en-tête, les onglets Amis / Groupes, le classement
  et les autres sections ne changent pas.
- **Publication** : photo aux coins arrondis (4:5, hauteur limitée sur ordi), durée en grand chiffre fin dans le coin
  (« 30′ de révision »), matière en petites capitales et « Séance terminée » en bas, série dans une pastille au trait.
  Sans photo : une affiche vert profond avec les mêmes informations. Les réactions deviennent des icônes sans bordure
  (vert Revio une fois envoyées) ; l'XP est discrète à droite ; le menu de la photo (signaler, supprimer) passe dans
  l'en-tête de la publication.
- **Accessibilité** : les inscriptions sur l'image sont décoratives (`aria-hidden`) ; la légende en dessous dit la même
  chose. Le nom des boutons Bravo est inchangé.

### D-148 — Finition : notifications nommées, lignes qui ne se coupent plus mal (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- **Notifications** : « a accepté ta demande d'ami. » s'affichait sans personne quand l'ami n'avait pas de nom affiché ;
  la liste utilise maintenant le même nom que partout (`userLabel` : nom affiché, sinon @pseudo).
- **Aujourd'hui** : « Histoire-Géographie · 20 min » ne laisse plus « min » seul à la ligne (espaces insécables).
- **Trophées** : la progression (« 0,5 h / 10 h ») ne commence plus par un « · » quand elle passe à la ligne.
- **Vérifié sans changement** : aucun débordement horizontal sur les 20 écrans connectés à 390 px ; les graphiques des
  statistiques se chargent à l'arrivée dans l'écran (normal, pas un bug).

### D-149 — Double appui sur une publication = cœur, avec un grand cœur animé (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- Un double appui (téléphone) ou un double clic (ordinateur) sur la photo ou l'affiche d'une séance du fil met le **cœur**
  (avant : le bravo). Un grand cœur blanc apparaît au centre, rebondit puis s'envole (environ 1 s) ; le petit bouton
  cœur se remplit et rebondit. Mouvement réduit : simple apparition/disparition.
- Comme sur les réseaux photo, un double appui ne retire jamais le cœur ; le bouton cœur reste le moyen accessible
  (et le seul pour le retirer). Le bravo reste sur son propre bouton. Aussi possible sur sa propre publication.
- Le double appui est détecté nous-mêmes (deux appuis à moins de 300 ms), car le double clic n'est pas fiable au doigt
  sur tous les téléphones ; `touch-action: manipulation` évite le zoom au double appui.

### D-150 — La feuille du binôme se baisse au doigt depuis son encoche (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- La bande du haut de la feuille (encoche et rangée du bouton Fermer) se tire vers le bas : la feuille suit le doigt
  au pixel près, le fond sombre s'éclaircit avec elle. Vers le haut, une petite résistance (12 px au plus).
- En lâchant : au-delà de 30 % de la hauteur de la feuille, ou sur un geste rapide (> 0,6 px/ms), elle glisse hors
  de l'écran et se ferme ; sinon elle revient en place en douceur. Mouvement réduit : sans glissement.
- Seuls des styles en ligne déplacent la fenêtre Radix : le focus, la touche Échap et le bouton Fermer (le moyen
  accessible) restent inchangés. Règles pures dans `social/domain/sheet-drag.ts`, testées.
- Seule la feuille du binôme a une encoche aujourd'hui ; `SheetGrabber` pourra servir aux autres feuilles.

### D-151 — Nouveau logo : le symbole « Formes » (piste n° 3 du tableau des logos) (Charles, avec l'accord des deux fondateurs, 31/12/2026)

- Le symbole : un carré encre (#14171F), la jambe du R en barre blanche, la boucle en demi-disque corail (#FF5A36),
  le pied en quart de disque bleu (#5B8CFF). Formes pures (`src/components/revio/symbol.tsx`), nettes à toutes tailles ;
  version une couleur (`mono`) prévue.
- Il remplace : le « R » cerclé de l'en-tête de l'app, le point coloré du mot « revio » (site, connexion, pages
  légales, guides, invitation, première visite : symbole + « revio »), les icônes d'écran d'accueil (iPhone, Android,
  version masquable avec les formes dans la zone sûre) et le favicon de l'onglet (16, 32, 48 px).
- Le nom reste écrit « Revio » / « revio » dans l'interface ; le mot dessiné « Révio » de la planche n'est pas repris.
- En sombre, un fin contour clair détache le carré du fond. Sur un téléphone où Revio est déjà installé, l'icône peut
  ne changer qu'après réinstallation (cache du système).
