"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";
import { cardRadius } from "@/components/revio/organic-radius";
import { canAfford, missingXp } from "../domain/balance";
import { BUILDINGS, buildingById, type BuildingId } from "../domain/catalog";
import { buyMessage } from "../domain/buy-outcome";
import { buyBuilding } from "../server/actions";

/**
 * The shop of the village (D-65): one row per building, with its price in XP. The button only asks the server, which
 * decides the price and the balance; this component never computes what is owed. A click makes ONE purchase key and
 * keeps it until the answer, so a double click cannot pay twice (the server also refuses it).
 */
export function VillageShop({ balance, built }: { balance: number; built: readonly BuildingId[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const keys = useRef(new Map<BuildingId, string>());
  const owned = new Set<string>(built);

  function buy(id: BuildingId) {
    if (pending) return;
    const key = keys.current.get(id) ?? `purchase:${crypto.randomUUID()}`;
    keys.current.set(id, key);
    startTransition(async () => {
      const res = await buyBuilding({ buildingId: id, key });
      const name = buildingById(id)?.name ?? "Ce bâtiment";
      if (!res.ok) {
        setMessage({ text: "Oups, l'achat n'a pas marché. Réessaie dans un instant.", ok: false });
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
        {BUILDINGS.map((b, i) => {
          const isOwned = owned.has(b.id);
          const affordable = canAfford(balance, b.price);
          return (
            <li
              key={b.id}
              style={cardRadius(i)}
              className={cn(
                "flex flex-col justify-between gap-3 p-4",
                isOwned ? "bg-revio-lilac" : "border-[1.5px] border-revio-lilac-line bg-card",
              )}
            >
              <div>
                <strong className="block font-heading text-lg font-extrabold">{b.name}</strong>
                <span className="block text-sm text-revio-text-readable">{b.blurb}</span>
                <span className="mt-1 block text-sm font-bold text-brand-text">
                  +{b.bonusPct} % d&apos;XP à chaque séance
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="font-heading text-base font-bold tabular-nums">{b.price} XP</span>
                {isOwned ? (
                  <span className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-bold text-brand-text">
                    <Check className="size-4" aria-hidden /> Construit
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!affordable || pending}
                    onClick={() => buy(b.id)}
                    aria-label={`Construire : ${b.name}, ${b.price} XP`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-revio-deep px-5 text-sm font-bold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:opacity-60"
                  >
                    <Hammer className="size-4" aria-hidden /> Construire
                  </button>
                )}
              </div>
              {!isOwned && !affordable && (
                <p className="text-sm text-revio-text-readable">
                  Il te manque {missingXp(balance, b.price)} XP.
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
