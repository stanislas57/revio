# Agenda : l'élément « bientôt » et son fond à coder

Il reste un élément affiché avec la mention « Bientôt » : le joker de série, dans la légende du mois
(`SoonBadge`, `src/modules/agenda/components/legend.tsx`). Les autres maquettes d'Agenda et de Notes ont été retirées
(D-69). Ce qui suit est une **proposition**. Règles de `CLAUDE.md` : nouvelle table = RLS + policies
`to authenticated` + cas dans `scripts/test-rls.mjs`.

## Agenda

| Élément (où)                        | Fond à coder                                                                                                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Joker utilisé** (légende du mois) | Table `streak_jokers` (user_id, used_on, unique) ; règle à décider avec Charles (nombre de jokers par mois, un joker protège un jour sans séance). Calcul de la série (`user_stats`) à adapter côté serveur ; les jours joker apparaissent en pointillé dans le mois. |
