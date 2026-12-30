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
  children,
}: {
  sessionId: string;
  name: string;
  /** A wide lime button with this text (the buddy duo, D-95) instead of the round arrow. */
  label?: string;
  /** A custom face (the friend's icon at the top of Amis, D-135) instead of the arrow. */
  children?: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const join = () =>
    startTransition(async () => {
      // On success the server redirects to Focus: there is no result to read.
      const res = await joinSession(sessionId);
      if (res && !res.ok) toast.error(res.error.message);
    });
  if (children) {
    return (
      <button
        type="button"
        disabled={pending}
        aria-label={`Rejoindre ${name}`}
        title={`Réviser en même temps que ${name}`}
        onClick={join}
        className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        {children}
      </button>
    );
  }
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
      onClick={join}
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
