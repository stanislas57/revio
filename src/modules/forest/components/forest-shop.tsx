"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { cn } from "@/lib/utils";
import { cardRadius } from "@/components/revio/organic-radius";
import { canAfford, missingXp } from "../domain/balance";
import { MAX_TREES, SPECIES, speciesById, type SpeciesId } from "../domain/catalog";
import { buyMessage } from "../domain/buy-outcome";
import { plantTree } from "../server/actions";

/**
 * The shop of the forest (D-69): one row per species, with its price in XP and how many are already planted. The button
 * only asks the server, which decides the price, the balance and the room; this component never computes what is owed.
 * A click makes ONE purchase key and keeps it until the answer, so a double click cannot pay twice (the server also
 * refuses it).
 */
export function ForestShop({
  balance,
  planted,
}: {
  balance: number;
  /** How many trees of each species are planted. */
  planted: Readonly<Partial<Record<SpeciesId, number>>>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const keys = useRef(new Map<SpeciesId, string>());
  const total = Object.values(planted).reduce((n, c) => n + (c ?? 0), 0);
  const full = total >= MAX_TREES;

  function plant(id: SpeciesId) {
    if (pending) return;
    const key = keys.current.get(id) ?? `purchase:${crypto.randomUUID()}`;
    keys.current.set(id, key);
    startTransition(async () => {
      const res = await plantTree({ species: id, key });
      const name = speciesById(id)?.name ?? "Cet arbre";
      if (!res.ok) {
        setMessage({ text: "Oups, la plantation n'a pas marché. Réessaie dans un instant.", ok: false });
        return;
      }
      keys.current.delete(id);
      setMessage({
        text: buyMessage(res.data, name),
        ok: res.data.outcome === "bought" || res.data.outcome === "already",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <ul aria-label="Boutique" className="grid gap-3 sm:grid-cols-2">
        {SPECIES.map((s, i) => {
          const affordable = !full && canAfford(balance, s.price);
          const count = planted[s.id] ?? 0;
          return (
            <li
              key={s.id}
              style={cardRadius(i)}
              className={cn(
                "flex flex-col justify-between gap-3 p-4",
                count > 0 ? "bg-revio-lilac" : "border-[1.5px] border-revio-lilac-line bg-card",
              )}
            >
              <div>
                <strong className="block font-heading text-lg font-extrabold">{s.name}</strong>
                <span className="block text-sm text-revio-text-readable">{s.blurb}</span>
                {count > 0 && (
                  <span className="mt-1 block text-sm font-bold text-brand-text">
                    {count} planté{count > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-heading text-base font-bold tabular-nums">{s.price} XP</span>
                <button
                  type="button"
                  disabled={!affordable || pending}
                  onClick={() => plant(s.id)}
                  aria-label={`Planter : ${s.name}, ${s.price} XP`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-revio-deep px-5 text-sm font-bold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:opacity-60"
                >
                  <Sprout className="size-4" aria-hidden /> Planter
                </button>
              </div>
              {!full && !canAfford(balance, s.price) && (
                <p className="text-sm text-revio-text-readable">
                  Il te manque {missingXp(balance, s.price)} XP.
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p
        role="status"
        aria-live="polite"
        className={cn("min-h-6 text-base font-semibold", message && !message.ok && "text-destructive")}
      >
        {message?.text}
      </p>
    </div>
  );
}
