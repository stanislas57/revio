# Module `social` — amis, fil, encouragements

Tables (migrations de Stan) : `friendships`, `posts`, `post_reactions`, lecture de `user_stats`. Les posts sont créés par
`finish_study_session` (jamais de note, la matière n'y figure que si l'auteur l'a autorisée, D-16). Un post est lisible
par son auteur et ses amis ; l'auteur peut le supprimer.

Ajouté par la PR `charles/focus-social-v2` (contrat `API_CONTRACTS.md` §4) :

- Serveur : `searchUsers` (préfixe du pseudo, 3 à 24 car.), `sendFriendRequest`, `respondFriendRequest`,
  `cancelFriendRequest`, `removeFriend`, `toggleReaction`, `listFriends`, `listFriendRequests`, `getLiveFriends`,
  `getFeed` (curseur, 20 max).
- UI : `FeedCard`, `ReactionButton`, `FriendsStudying`, `FriendList`, `FriendRequests`, `FriendSearch`, `UserAvatar`.
- « Amis en révision » : séance partagée avec heartbeat < 3 min ; page rafraîchie toutes les 30 s (D-19). La matière n'est
  jamais montrée en direct (table privée).

Pas encore : `getSocialProfile`, blocage, signalement, `deletePost`, bouton « voir plus » du fil (l'API le gère),
limitation de débit de la recherche (`rate_limited` n'est jamais renvoyé).

## Invitations par lien (`share-invite.tsx`, `/invite/[code]`)

Le lien `…/invite/<pseudo>` est personnel et **sans table** : son code est le pseudo, déjà public (les amis le cherchent).
Il n'expose rien de plus. Un visiteur qui l'ouvre voit une page d'accueil neutre (un visiteur anonyme ne peut pas lire les
profils), son code est gardé une semaine dans un cookie (`revio-invite`, qui ne contient que le pseudo), puis, **après l'inscription ou la
connexion et l'onboarding**, la mise en page de l'app envoie la demande d'ami (`acceptPendingInvite`, qui passe par
`sendFriendRequest` : mêmes règles et même RLS qu'une demande tapée à la main) et supprime le cookie : jamais deux fois.
Un utilisateur déjà connecté est envoyé sur Social. Partage : QR code (`uqr`, MIT), feuille de partage du téléphone
(`navigator.share`, qui liste Instagram, Snapchat, Messenger…), WhatsApp (`wa.me`), SMS (`sms:`), Snapchat
(`snapchat.com/scan?attachmentUrl=`, lien public non vérifié sur un vrai compte), « Copier le lien ». Instagram et Messenger
n'ont pas de lien web sans identifiant d'application : ils passent par la feuille de partage, sinon le lien est copié avec
une note. Limites : le lien n'expire pas (changer de pseudo l'invalide) et il n'est pas à usage unique.

## La page Social (design de l'application)

Carte « En révision maintenant » (amis en séance partagée), fil d'activité en cartes, « Mes amis », demandes, ajout et invitation ;
à côté du fil, « Classement de la semaine » (les XP de la semaine de toi et de tes amis, jamais une note). Un palier de série
du fil est une carte violet profond qui invite à un bravo. **Absents faute de données** (aucune table, aucun serveur) : duel
express, binôme, ligue, groupes, « Ma classe », fiches partagées. Rien n'est simulé : ils n'apparaissent pas.

## Social exact du design (D-39)

Apparence de l'archive « Social » (web et téléphone), couleurs de D-33. En-tête : « N amis en ligne · M nouveautés » (amis en
séance partagée, notifications non lues), onglets **Amis / Ma classe / Groupes** (`?onglet=`), recherche d'un ami (les premières
lettres du pseudo, réponse dans « Ajouter un ami » : `?q=`, lue côté serveur avec `searchUsers`). « En révision maintenant » : une
carte par ami avec l'anneau d'une heure, le prénom, la matière **seulement si l'ami la partage** et les minutes ; une colonne
d'avatars sur téléphone. Fil : carte blanche (initiales, « a terminé 30 min de … », il y a 2 h, « +80 XP » en pastille lime, la
séance sur un panneau pointillé, « Bravo ») ; palier de série = carte Violet profond à confettis qui invite à un bravo.
« Classement de la semaine » remplace la « Ligue » du design (les XP de la semaine entre amis, sans ligue ni promotion).

**Onglets Ma classe et Groupes** : ils s'ouvrent sur une carte « Pas encore disponible » (`NotImplemented`), rien n'est enregistré.

**Affichés avec des exemples, sans fond** (aucune table ni serveur ; `components/mock-social.tsx`, chaque bloc marqué « Données
d'exemple », boutons éteints) : fiches partagées et « Réviser la fiche », « +40 XP si révisée », réactions éclair / cœur et
commentaires, bouton « Rejoindre », duel express, groupe (« Prépa bac SES »), binôme, ligue (« Bronze », « Fin dans 2 j », ▲2).
Le fond est à coder par Stan : `docs/SOCIAL-BACKEND.md`. Absent : « Ma classe » (onglet « Pas encore disponible »).
