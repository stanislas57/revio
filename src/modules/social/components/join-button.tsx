"use client";

import { useTransition } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { joinSession } from "../server/join-actions";

/** The arrow of a friend in a session (« Rejoindre »): starts your own session at the same time. */
export function JoinButton({ sessionId, name }: { sessionId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      disabled={pending}
      aria-label={`Rejoindre ${name}`}
      title="Réviser en même temps"
      className="size-11 shrink-0 rounded-full bg-revio-deep p-0 text-white"
      onClick={() =>
        startTransition(async () => {
          // On success the server redirects to Focus: there is no result to read.
          const res = await joinSession(sessionId);
          if (res && !res.ok) toast.error(res.error.message);
        })
      }
    >
      <ArrowRight aria-hidden />
    </Button>
  );
}
