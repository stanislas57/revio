"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { startSession } from "@/modules/focus/server/actions";

/** « Lancer maintenant » of « Aujourd'hui » (D-127): starts the session Revio picked, then opens Réviser. */
export function TodayLaunch({
  subjectId,
  minutes,
  share,
  label,
}: {
  subjectId: string | null;
  minutes: number;
  share: boolean;
  label: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        aria-label={label}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await startSession({
              mode: "countdown",
              plannedMinutes: minutes,
              subjectId: subjectId ?? undefined,
              visibility: share ? "friends" : "private",
            });
            if (!res.ok) {
              setError(res.error.message);
              return;
            }
            router.push("/focus");
          })
        }
        className="flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-[#aef368] px-6 font-heading text-base font-black text-[#0a3734] outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 motion-safe:active:scale-[0.98]"
      >
        <Play aria-hidden className="size-5 fill-current" /> {pending ? "Lancement…" : "Lancer maintenant"}
      </button>
      {error && (
        <p role="alert" className="text-center text-sm text-[#ffd2c2]">
          {error}
        </p>
      )}
    </div>
  );
}
