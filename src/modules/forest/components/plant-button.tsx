"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Play } from "lucide-react";
import { startSession } from "@/modules/focus/server/actions";

/** A first tree (« Pousse ») needs 10 minutes (D-130). */
const FIRST_TREE_MINUTES = 10;

const CLASS =
  "flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-revio-lime font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-60";

/**
 * The Forêt button says what it does (passe de finition, D-134): with no tree yet, it starts a 10-minute session at once;
 * afterwards it opens Réviser, to choose the duration and the subject.
 */
export function PlantButton({ firstTree }: { firstTree: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (!firstTree) {
    return (
      <Link href="/focus" className={CLASS}>
        <Play className="size-4" aria-hidden /> Planter un nouvel arbre
      </Link>
    );
  }
  const plant = () =>
    start(async () => {
      const res = await startSession({ mode: "countdown", plannedMinutes: FIRST_TREE_MINUTES });
      if (!res.ok) return setError(res.error.message);
      setError(null);
      router.push("/focus");
    });
  return (
    <div className="space-y-2">
      <button type="button" onClick={plant} disabled={pending} className={CLASS}>
        <Play className="size-4" aria-hidden /> Planter mon premier arbre · {FIRST_TREE_MINUTES} min
      </button>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
