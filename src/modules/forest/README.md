# Module `village` — Responsable : Charles

« Mon village » : l'XP gagnée se dépense en bâtiments (décision D-65). Phase 1, PR 1 : base de données, serveur et
règles pures ; la page « Mon village » vient dans la PR suivante.

- **Aucune écriture d'XP par le client.** `village_buy(p_building, p_key)` (SQL `security definer`) décide le prix
  (`village_price`), vérifie le solde et écrit l'achat dans `village_purchases` en une étape atomique (verrou consultatif
  par personne). Clé d'idempotence `purchase:<uuid>` : un double clic ne paie jamais deux fois.
- **Le journal d'XP n'est jamais débité.** Niveau, trophées et ligue lisent `sum(xp_transactions.amount)` : un achat
  ne les fait pas baisser. Solde dépensable = XP gagnée − somme des `cost` (`village_balance()`), calculé, jamais stocké.
- **Abandonner une séance** (`cancel_study_session`) ne retire rien : ni solde, ni achats.
- Table `village_purchases` : propriétaire seulement (lecture), aucune écriture cliente, incluse dans l'export et
  supprimée avec le compte. Cas dans `scripts/test-rls.mjs`.
- `domain/` : catalogue (miroir du SQL, un test les compare), solde, réponses de l'achat. `server/` : `getMyVillage()`,
  `buyBuilding()` (Zod + `requireUser()`).
- Pas encore : la page, l'avatar, les habitants, la 3D, le blocage du téléphone.

**Bonus d'XP (D-67)** : chaque bâtiment ajoute un pourcentage à l'XP de durée d'une séance terminée (cabane 3, atelier 5,
bibliothèque 7, fontaine 10, plafond 25). Règles en SQL (`village_bonus_pct`, `village_bonus_pct_for`) et dans
`finish_study_session` ; copie d'affichage dans `domain/bonus.ts` (un test les compare). Ligne `village_bonus` dans le journal
d'XP (niveau, trophées, solde ; pas la ligue). Aucune nouvelle table.
**Mon île (profil)** : `IslandCard` sur le profil (la scène, la progression, la prochaine étape) et section « Ma progression » sur
la page de l'île (`domain/progress.ts`, `IslandProgress`). Si la base ne répond pas (migrations non appliquées par exemple),
`getMyVillageOrNull()` renvoie null : la carte et la page le disent gentiment au lieu d'échouer en entier.
