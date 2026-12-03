/**
 * The spendable XP (D-65). The XP ledger is never debited: the level, the trophies and the league keep reading
 * the XP EARNED, and what was spent on buildings is subtracted only here. Pure, mirrored by `village_balance()` in SQL.
 */

export function spendableXp(earnedXp: number, spentXp: number): number {
  return Math.max(0, Math.floor(earnedXp) - Math.floor(spentXp));
}

export function canAfford(balance: number, price: number): boolean {
  return Number.isFinite(balance) && Number.isFinite(price) && price > 0 && balance >= price;
}

/** XP still missing for a price, 0 when it can be bought. */
export function missingXp(balance: number, price: number): number {
  return Math.max(0, price - balance);
}
