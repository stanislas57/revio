"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play } from "lucide-react";
import { startSession } from "@/modules/focus/server/actions";

/**
 * « Lancer » on today's advice (D-100): starts right away a session of the suggested length on that subject — no stop
 * on the start form. The sharing follows the person's setting, as on the form. The page then shows the running session.
 */
export function LaunchAdvice({
  subjectId,
  subjectName,
  minutes,
  share,
}: {
  subjectId: string;
  subjectName: string;
  minutes: number;
  share: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-1.5">
      <button
        type="button"
        disabled={pending}
        aria-label={`${subjectName} : lancer ${minutes} min`}
        onClick={() =>
          start(async () => {
            const res = await startSession({
              mode: "countdown",
              plannedMinutes: minutes,
              subjectId,
              visibility: share ? "friends" : "private",
            });
            setError(res.ok ? null : res.error.message);
            if (res.ok) {
              window.scrollTo({ top: 0 });
              router.refresh();
            }
          })
        }
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-revio-lime px-4 text-sm font-bold text-revio-midnight transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-70 motion-reduce:transition-none motion-reduce:hover:scale-100"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Play className="size-4" aria-hidden />
        )}
        Lancer {minutes} min
      </button>
      {error && (
        <p role="alert" className="text-sm font-semibold text-[#ffd6ec]">
          {error}
        </p>
      )}
    </div>
  );
}
