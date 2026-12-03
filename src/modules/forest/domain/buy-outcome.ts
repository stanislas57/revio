import { z } from "zod";

/** What `forest_buy` answers. Pure so it can be tested and shown in French by the UI. */
const schema = z.object({
  outcome: z.enum(["bought", "already", "insufficient", "full", "unknown"]),
  balance: z.number().int(),
  price: z.number().int().optional(),
});

export type BuyOutcome = z.infer<typeof schema>;

export function parseBuyOutcome(raw: unknown): BuyOutcome | null {
  const r = schema.safeParse(raw);
  return r.success ? r.data : null;
}

/** A short message for the person, in French (tutoiement). `name` is the species name, e.g. « Chêne ». */
export function buyMessage(o: BuyOutcome, name: string): string {
  switch (o.outcome) {
    case "bought":
      return `Bravo ! ${name} planté dans ta forêt.`;
    case "already":
      return `${name} est déjà planté.`;
    case "insufficient":
      return o.price !== undefined
        ? `Il te manque ${Math.max(0, o.price - o.balance)} XP. Une séance de plus !`
        : "Pas assez d'XP pour l'instant. Une séance de plus !";
    case "full":
      return "Ta clairière est pleine : 25 arbres, quelle forêt !";
    case "unknown":
      return "Cet arbre n'existe pas.";
  }
}
