"use client";

import { useTransition } from "react";
import { ArrowRight, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { joinSession } from "../server/join-actions";

/** The arrow of a friend in a session (« Rejoindre »): starts your own session at the same time. */
export function JoinButton({
  sessionId,
  name,
  label,
}: {
  sessionId: string;
  name: string;
  /** A wide lime button with this text (the buddy duo, D-95) instead of the round arrow. */
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      disabled={pending}
      aria-label={label ? undefined : `Rejoindre ${name}`}
      title="Réviser en même temps"
      className={
        label
          ? "min-h-12 w-full rounded-full bg-revio-lime px-5 font-heading text-base font-bold text-revio-midnight hover:bg-revio-lime/90 focus-visible:ring-white/60"
          : "size-11 shrink-0 rounded-full bg-revio-deep p-0 text-white"
      }
      onClick={() =>
        startTransition(async () => {
          // On success the server redirects to Focus: there is no result to read.
          const res = await joinSession(sessionId);
          if (res && !res.ok) toast.error(res.error.message);
        })
      }
    >
      {label ? (
        <>
          <Play aria-hidden /> {label}
        </>
      ) : (
        <ArrowRight aria-hidden />
      )}
    </Button>
  );
}
