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

Pas encore : `getSocialProfile`, `deletePost`, bouton « voir plus » du fil (l'API le gère),
limitation de débit de la recherche (`rate_limited` n'est jamais renvoyé).

## Invitations par lien (`share-invite.tsx`, `/invite/[code]`)

Le lien `…/invite/<pseudo>` est personnel et **sans table** : son code est le pseudo, déjà public (les amis le cherchent).
Il n'expose rien de plus. Un visiteur qui l'ouvre voit une page d'accueil neutre (un visiteur anonyme ne peut pas lire les
profils), son code est gardé une semaine dans un cookie (`revio-invite`, qui ne contient que le pseudo), puis, **après l'inscription ou la
connexion et l'onboarding**, la mise en page de l'app envoie la demande d'ami (`acceptPendingInvite`, qui passe par
`sendFriendRequest` : mêmes règles et même RLS qu'une demande tapée à la main) et supprime le cookie : jamais deux fois.
Un utilisateur déjà connecté est envoyé sur Social. **Un seul bouton « Inviter un ami » (D-52)** : il ouvre la feuille de partage du système quand le navigateur en a une ; sinon, et seulement après le clic, une fenêtre propose les choix (aucune liste sur la page). Partage : QR code (`uqr`, MIT), feuille de partage du téléphone
(`navigator.share`, qui liste Instagram, Snapchat, Messenger…), WhatsApp (`wa.me`), SMS (`sms:`), Snapchat
(`snapchat.com/scan?attachmentUrl=`, lien public non vérifié sur un vrai compte), « Copier le lien ». Instagram et Messenger
n'ont pas de lien web sans identifiant d'application : ils passent par la feuille de partage, sinon le lien est copié avec
une note. Limites : le lien n'expire pas (changer de pseudo l'invalide) et il n'est pas à usage unique.

## La page Social (design de l'application)

Carte « En révision maintenant » (amis en séance partagée), fil d'activité en cartes, « Mes amis », demandes, ajout et invitation ;
à côté du fil, la ligue de la semaine (les XP de toi et de tes amis, jamais une note). Un palier de série
du fil est une carte violet profond qui invite à un bravo. **Absents faute de données** (aucune table, aucun serveur) : duel
express, ligue, groupes, « Ma classe », fiches partagées. Rien n'est simulé : ils n'apparaissent pas.

## Social exact du design (D-39)

Apparence de l'archive « Social » (web et téléphone), couleurs de D-33. En-tête : « N amis en ligne · M nouveautés » (amis en
séance partagée, notifications non lues), onglets **Amis / Groupes** (`?onglet=`), recherche d'un ami (les premières
lettres du pseudo, réponse dans « Ajouter un ami » : `?q=`, lue côté serveur avec `searchUsers`). « En révision maintenant » : une
carte par ami avec l'anneau d'une heure, le prénom, la matière **seulement si l'ami la partage** et les minutes ; une colonne
d'avatars sur téléphone. Fil : carte blanche (initiales, « a terminé 30 min de … », il y a 2 h, « +80 XP » en pastille lime, la
séance sur un panneau pointillé, « Bravo ») ; palier de série = carte Violet profond à confettis qui invite à un bravo.
À côté du fil, la « Ligue » (voir plus bas).

**Fond** : les éléments d'abord montrés avec des exemples sont tous branchés (sections ci-dessous,
`docs/SOCIAL-BACKEND.md`). « Ma classe » et l'exemple de profil d'ami ont été retirés (D-86).

## Réactions, commentaires et modération (migration `20261129130000_social_reactions_comments.sql`)

Sur chaque publication : bravo, éclair, cœur (un de chaque par personne) et des commentaires (280 caractères), lisibles par
l'auteur de la publication et ses amis. Conventions Revio, **imposées par la base** : suppression par l'auteur du commentaire
ou de la publication, pas de modification, liens refusés, 20 commentaires au plus par 10 minutes. Signalement : le commentaire
disparaît aussitôt pour la personne qui signale, et pour tous sauf son auteur après 2 personnes. Blocage (`block_user`) :
amitié supprimée, nouvelle demande impossible dans les deux sens, commentaires masqués des deux côtés, la personne bloquée
n'est pas prévenue. La notification « commentaire » ne porte jamais le texte et se coupe dans les réglages de notification.

**Personne n'est alerté d'un signalement** et il n'y a pas d'écran de modération. Les fondateurs les relisent dans l'éditeur
SQL de Supabase :

```sql
select r.created_at, r.reason, c.body, c.hidden_at, c.id as comment_id, p.username as author
from public.comment_reports r
join public.post_comments c on c.id = r.comment_id
join public.profiles p on p.id = c.user_id
order by r.created_at desc;
```

Limites : un commentaire supprimé emporte ses signalements (pas de trace gardée) ; le filtre de liens se contourne en écrivant
l'adresse autrement ; aucun filtre de mots ni de numéros de téléphone ; les réactions d'une personne bloquée restent comptées
sur les publications d'un ami commun.

## « Rejoindre » un ami en séance (migration `20261129140000_social_join_session.sql`)

La flèche lance **ta propre** séance (`join_study_session`), liée par `study_sessions.joined_from`, puis ouvre Focus. Possible
seulement sur une séance en cours, partagée, active depuis moins de 3 minutes, d'un ami qui montre son statut en direct et
accepte d'être rejoint (réglage « Accepter qu'on me rejoigne », activé par défaut — convention Revio). Seuls le mode et, pour un
minuteur, les minutes restantes (5 au moins) sont repris ; jamais la matière. Les deux séances sont ensuite indépendantes et
l'XP reste calculée par `finish_study_session`. L'hôte reçoit une notification, une seule par séance et par personne.
Pas de salon commun : rien n'affiche « vous révisez ensemble » après le départ.

## Groupes (migration `20261129150000_social_groups.sql`)

Onglet **Groupes** : créer un groupe (nom de 3 à 40 caractères sans lien, objectif commun de 1 à 100 h par semaine), y inviter
un ami, accepter ou refuser, quitter ; la personne qui possède le groupe peut retirer quelqu'un ou le supprimer. Conventions
Revio : 8 personnes par groupe (invitations comprises), 5 groupes par personne. Un groupe n'est lisible que par ses membres et
ses invités ; on n'y entre qu'en acceptant, et les membres qui ne sont pas amis entre eux y voient leurs pseudos. La barre
(`group_week_progress`) n'additionne que les minutes **déjà publiées dans le fil** cette semaine : supprimer une publication les
retire. Si la personne qui possède le groupe part, il passe au plus ancien membre ; vide, il disparaît. Une invitation entre
deux personnes qui se bloquent est retirée ; bloqué·es, elles ne se voient plus dans la barre (leurs minutes ne sont alors pas
comptées pour l'une chez l'autre). Pas de renommage ni de changement d'objectif, pas d'invitation par lien.

**Emoji** (migration `20261208100000_group_emoji.sql`, D-87) : un parmi 16 d'une liste fermée, ou aucun ; choisi à la
création, changé par la personne qui possède le groupe (`set_group_emoji`). Pas de photo ni de texte libre.

**Discussion** (migration `20261208110000_group_messages.sql`, D-88) : membres seulement, 280 caractères sans lien, 20
messages par 10 minutes, suppression par l'auteur ou la personne qui possède le groupe, signalement et blocage comme les
commentaires. Les 50 derniers messages, sans notification ni compteur, sans temps réel. Relecture des signalements :

```sql
select r.created_at, r.reason, m.body, m.hidden_at, m.group_id, p.username as author
from public.group_message_reports r
join public.group_messages m on m.id = r.message_id
join public.profiles p on p.id = m.user_id
order by r.created_at desc;
```

**Défis entre groupes** (migration `20261208120000_group_challenges.sql`, D-89) : la personne qui possède le groupe défie
un ami, qui répond sous 48 h avec un groupe à lui. 7 jours ; score = minutes publiées pendant le défi divisées par le
nombre de membres (convention Revio), sans XP. L'autre groupe ne voit que nom, emoji, taille et moyenne. Un défi ouvert
par groupe, arrêt par l'un des deux propriétaires, résultat affiché 7 jours.

## Binôme (migration `20261129160000_social_buddies.sql`)

Un ami propose, l'autre accepte ; un seul binôme à la fois et une seule proposition envoyée en attente. **Série à deux**
(`buddy_streak`) : jours consécutifs où les deux ont validé leur journée (règle de la série personnelle : 10 minutes de séances
terminées, chacun dans son fuseau), depuis le jour du binôme ; aujourd'hui ne la casse pas tant qu'il n'est pas fini. Elle dit
donc au binôme quels jours tu as validés, **séances privées comprises** : la proposition le dit avant d'accepter ; seul le
nombre sort de la base. « Révise en ce moment » vient du statut en direct habituel. Rendez-vous : un moment dans les 30 jours
et 40 caractères sans lien, vus des deux seulement, affichés jusqu'à une heure après (aucun rappel envoyé). Retirer l'ami ou
le bloquer met fin au binôme. Conventions Revio.

Carte du binôme (D-95) : carte violette de la maquette téléphone. **Défi du jour à deux** : `buddy_today()`
(`security definer`) rend les minutes de séances terminées aujourd'hui de chacun, plafonnées à 25 ; seuls les deux
binômes le voient. **Encourager** : un des quatre emojis 💪 🔥 👏 🌱 (`cheer_buddy(p_emoji)`), une fois par jour,
jamais de texte ; la notification garde l'emoji (colonne `notifications.cheer`, non modifiable par le client).

## Fiches partagées (migration `20261129170000_social_sheets.sql`)

`/social/fiches` : écrire une fiche (titre, matière **tapée à la main** et facultative, 1 à 50 cartes) ; la créer la partage avec
les amis et ajoute une publication au fil (réactions et commentaires compris). Pas de modification, suppression par l'auteur ;
10 fiches par jour au plus, liens refusés. `/social/fiches/[id]` : réviser carte par carte. **XP** (conventions Revio, accordée
par `complete_sheet_review` seulement) : +40 à un ami, fiches de 5 cartes au moins, 3 s au moins par carte entre le début et la
fin, une fois par fiche et par personne (`sheet:<fiche>:<personne>`), 3 fiches récompensées par jour. **La base ne peut pas
savoir si les cartes ont été lues** : ces limites bornent l'abus (au pire 120 XP par jour) sans l'empêcher. « Révisée par N
amis » est un nombre seul. Signalement : comme pour les commentaires (masquée pour qui signale, puis pour tous après 2 ;
relecture à la main : tables `sheet_reports` et `study_sheets`). Aucune importation depuis les matières, notes ou documents.

## Duel express (migration `20261129180000_social_duels.sql`)

`/social/duels` : défier un ami sur une fiche que **les deux** peuvent lire (5 cartes et 4 réponses différentes au moins). La
base tire 5 questions ; chacune a la réponse de sa carte et 3 réponses d'autres cartes. Chacun joue quand il veut pendant 48 h ;
la bonne réponse ne sort de la base qu'après le choix, les points sont comptés par la base, et le score de l'autre n'apparaît
qu'une fois ses 5 réponses données. « Prendre ma revanche » = nouveau duel. Un duel ouvert par paire, 10 lancés par jour.
**Pas d'XP** : les deux peuvent lire la fiche, c'est un jeu, pas un examen. Pas de chronomètre par question. Retirer l'ami ou
supprimer la fiche supprime les duels. Conventions Revio.

## Ligue (migration `20261129190000_social_league.sql`)

À côté du fil, à la place de l'ancienne carte « Classement de la semaine » (la page `/social/classement` ne change pas).
**Convention Revio** : c'est le classement de la semaine **entre amis** (aucun inconnu, aucun tirage de groupes) ; le palier ne
dépend que de **tes** XP de la semaine précédente (Bronze, Argent à 300, Or à 1 000) ; « ▲N » = places gagnées par rapport à
la semaine dernière parmi les mêmes personnes (rien si tu n'avais pas d'XP) ; « Fin dans N j » jusqu'au lundi 0 h de ton
fuseau. `weekly_league` relit `xp_transactions` : aucune nouvelle table. Mêmes participants et même retrait que le classement.
Pas de montée ni de descente enregistrée.
