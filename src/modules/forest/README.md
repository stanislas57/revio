# Module `forest` — Responsable : Charles

« Ma forêt » : l'XP gagnée se dépense en arbres (décision D-69, qui remplace « Mon village » de D-65 et D-67).

- **Aucune écriture d'XP par le client.** `forest_buy(p_species, p_key)` (SQL `security definer`) décide le prix
  (`forest_price`), vérifie le solde et la place (25 arbres) et écrit l'arbre dans `forest_trees` en une étape atomique
  (verrou consultatif par personne). Clé d'idempotence `purchase:<uuid>` : un double clic ne paie jamais deux fois.
- **Le journal d'XP n'est jamais débité.** Niveau, trophées et ligue lisent `sum(xp_transactions.amount)` : planter ne les
  fait pas baisser. Solde dépensable = XP gagnée − somme des `cost` (`forest_balance()`), calculé, jamais stocké.
- **Bonus d'XP** : +1 % de l'XP de durée d'une séance terminée par tranche de 100 XP plantés, 25 % au plus
  (`forest_bonus_pct_for`, `finish_study_session`). Ligne `forest_bonus` du journal : niveau, trophées et solde, pas la ligue.
  Copie d'affichage dans `domain/bonus.ts` (un test la compare au SQL).
- **Abandonner une séance** ne retire rien : ni solde, ni arbres.
- Table `forest_trees` : propriétaire seulement (lecture), aucune écriture cliente, incluse dans l'export et supprimée avec le
  compte. Cas dans `scripts/test-rls.mjs`.
- `domain/` : catalogue (miroir du SQL, un test les compare), solde, bonus, progression, réponses de l'achat. `server/` :
  `getMyForest()`, `getMyForestOrNull()` (la page le dit gentiment si la base ne répond pas), `plantTree()` (Zod + `requireUser()`).
- `components/` : `ForestShop`, `ForestProgress`, `ForestCard` (profil).
- Pas encore : la scène de la forêt (rivière, décors, animaux, croissance), l'avatar.
