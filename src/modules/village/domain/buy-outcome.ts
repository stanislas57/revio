import { z } from "zod";

/** What `village_buy` answers. Pure so it can be tested and shown in French by the UI. */
const schema = z.object({
  outcome: z.enum(["bought", "already", "owned", "insufficient", "unknown"]),
  balance: z.number().int(),
  price: z.number().int().optional(),
});

export type BuyOutcome = z.infer<typeof schema>;

export function parseBuyOutcome(raw: unknown): BuyOutcome | null {
  const r = schema.safeParse(raw);
  return r.success ? r.data : null;
}

/** A short message for the person, in French (tutoiement). */
export function buyMessage(o: BuyOutcome, name: string): string {
  switch (o.outcome) {
    case "bought":
      return `${name} est construit(e) !`;
    case "already":
      return `${name} est déjà construit(e).`;
    case "owned":
      return `Tu as déjà ${name}.`;
    case "insufficient":
      return o.price !== undefined
        ? `Il te manque ${Math.max(0, o.price - o.balance)} XP. Une séance de plus !`
        : "Pas assez d'XP pour l'instant. Une séance de plus !";
    case "unknown":
      return "Ce bâtiment n'existe pas.";
  }
}
