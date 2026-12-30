# Revio sur l'App Store et Google Play — plan

Plan proposé le 30/12/2026. **Rien n'est commencé, rien n'est acheté.** Les deux comptes développeur sont payants : ils
demandent l'accord des deux fondateurs (CLAUDE.md, « Aucune dépense »). Les règles des stores changent souvent :
chaque point marqué _à revérifier_ doit être relu sur le site d'Apple ou de Google au moment de s'inscrire.

## En une phrase

Garder une seule base de code (le site Next.js actuel) et l'emballer dans une vraie appli avec **Capacitor**, en ajoutant
ce que le web ne sait pas faire et qu'Apple exige pour accepter une appli : notifications natives, notification de fin
de séance écran verrouillé, vibrations, partage natif.

## Pourquoi Capacitor (et pas une réécriture)

| Option                                 | Pour                                                                    | Contre                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Capacitor** (recommandé)             | Même code, même équipe, une appli iOS + Android ; plugins natifs prêts. | L'appli charge le site hébergé : il faut une vraie valeur native pour passer la validation d'Apple. |
| TWA (Android seulement)                | Très simple pour Google Play, quasi rien à coder.                       | Rien pour l'iPhone ; aucune fonction native en plus.                                                |
| Réécriture native (React Native/Swift) | Meilleure sensation possible.                                           | Des mois de travail, deux bases de code, changement de stack (accord des deux fondateurs, D-xxx).   |

Revio utilise des Server Actions et des pages rendues par le serveur : il ne peut pas être exporté en site statique.
L'appli Capacitor ouvrira donc `https://revio-…` (le site en ligne) dans une vue native, avec les plugins par-dessus.

## Ce qui est déjà prêt dans Revio

- Connexion par e-mail et mot de passe seulement : **« Se connecter avec Apple » n'est pas obligatoire** (il ne l'est que
  si l'appli propose Google, Facebook…).
- **Suppression du compte dans l'appli** (Profil › Confidentialité, `delete_my_account`) : exigée par Apple et Google.
- Contenus des élèves (fil, photos, discussions, fiches) : **signaler et bloquer** existent, exigés pour le contenu
  généré par les utilisateurs.
- Pages légales (confidentialité, conditions, mentions), icônes (D-137), manifeste, mode plein écran.

## Ce qu'il faut ajouter (code)

1. **Projet Capacitor** (`ios/`, `android/`, `capacitor.config.ts`) pointé sur le site en ligne, écran de démarrage
   aux couleurs de Revio, liens externes ouverts dans le navigateur. _Changement de structure : à consigner dans
   DECISIONS.md._
2. **Notification de fin de séance locale** (`@capacitor/local-notifications`) : programmée sur le téléphone au
   lancement d'une séance prévue, annulée si la séance s'arrête. Elle arrive **écran verrouillé, même sur iPhone**, sans
   serveur : c'est la limite connue de D-140 qui disparaît.
3. **Notifications push natives** (`@capacitor/push-notifications`, via Firebase Cloud Messaging, gratuit) pour le
   rappel du jour et les demandes d'ami. Côté serveur : une table des appareils (migration, RLS propriétaire seul, cas
   dans `scripts/test-rls.mjs`) et l'envoi FCM à côté du web push actuel.
4. **Petits gestes natifs** : vibration à la fin (`@capacitor/haptics`), feuille de partage native pour « Inviter un
   ami » (`@capacitor/share`), écran gardé allumé (`@capacitor-community/keep-awake`).
5. **Dans l'appli, ne plus proposer « Ajouter à l'écran d'accueil »** (D-137) ; sur le site, le remplacer par les liens
   des stores une fois les applis publiées.
6. **Tests** : les e2e actuels restent valables (même site) ; ajouter un test manuel sur appareil par version.

## Comptes et coûts (accord des deux fondateurs)

| Poste                    | Coût                    | Remarque                                                                                                                                  |
| ------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Apple Developer Program  | 99 $ / an               | Compte « individuel » (ton nom apparaît comme vendeur) ou « organisation » (une société + numéro D-U-N-S, gratuit).                       |
| Google Play Console      | 25 $ une fois           | Un compte personnel récent doit faire un **test fermé avec au moins 12 testeurs pendant 14 jours** avant la publication (_à revérifier_). |
| Firebase (notifications) | 0 €                     | Offre gratuite suffisante pour ce volume.                                                                                                 |
| Mac pour compiler iOS    | 0 € si un Mac est dispo | Sinon un service de compilation en ligne (offres gratuites limitées, _à revérifier_).                                                     |

## Ce que demandent les stores (à préparer)

- **Fiches** : nom, sous-titre, description, mots-clés, captures (iPhone 6,7" et 6,5", Android), icône 1024 px,
  catégorie Éducation.
- **Confidentialité** : formulaire « App Privacy » d'Apple et « Sécurité des données » de Google, cohérents avec la
  politique de confidentialité (notes jamais partagées, photos 24 h, pas de publicité, pas de revente).
- **Âge** : questionnaire de classification ; avec discussions et photos entre élèves, la note sera plus élevée que
  4+. Utilisateurs possiblement de moins de 15 ans en France : consentement parental à prévoir pour eux (RGPD, âge de 15
  ans en France) — **décision des fondateurs, à faire valider**.
- **Compte de démonstration** pour les relecteurs d'Apple et de Google (pseudo + mot de passe, quelques notes).
- **Validation Apple, règle 4.2** (« fonctionnalité minimale ») : une appli qui n'est qu'un site emballé est refusée.
  Les points 2 à 4 ci-dessus sont la réponse ; les citer dans la note au relecteur.

## Étapes et durée estimée

| Étape                                                                              | Qui                 | Durée estimée                                    |
| ---------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------ |
| 1. Accord sur les dépenses, choix individuel / société, décision moins de 15 ans   | Stan + Charles      | à décider                                        |
| 2. Projet Capacitor + notification de fin locale + gestes natifs (Android d'abord) | Claude              | 2 à 3 jours de travail                           |
| 3. Push natives (FCM, table des appareils, envoi serveur)                          | Claude              | 2 jours                                          |
| 4. Comptes Apple et Google, clé APNs, projet Firebase                              | Stan ou Charles     | 1 jour (+ attente de validation du compte Apple) |
| 5. Test fermé Google Play (12 testeurs, 14 jours) et TestFlight sur iPhone         | 12 élèves           | 2 semaines                                       |
| 6. Fiches, captures, formulaires de confidentialité                                | Claude + fondateurs | 1 jour                                           |
| 7. Envoi en validation (Apple : souvent 1 à 3 jours, refus possible)               | —                   | quelques jours                                   |

**Au total : environ 3 à 4 semaines** du feu vert à la publication, dont deux de test fermé imposé par Google. Les
durées de travail sont des estimations, pas des engagements.

## Décisions à prendre maintenant

1. Payer les comptes (99 $/an Apple, 25 $ Google) : oui / non / plus tard.
2. Compte individuel (au nom d'un fondateur) ou société.
3. Âge minimum et consentement parental sous 15 ans.
4. Commencer par Android seul (plus rapide, pas de Mac) ou les deux d'un coup.
