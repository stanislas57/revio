"use client";

import { useOptimistic, useTransition } from "react";
import { Heart, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toggleReaction } from "../server/actions";

const KINDS = {
  bolt: { Icon: Zap, label: "éclair" },
  heart: { Icon: Heart, label: "cœur" },
} as const;

/** The round lightning and heart buttons of the design. The database decides the final state. */
export function ReactionKindButton({
  postId,
  kind,
  count,
  reacted,
  quiet = false,
}: {
  postId: string;
  kind: keyof typeof KINDS;
  count: number;
  reacted: boolean;
  /** The feed (D-147): a borderless icon. */
  quiet?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [state, setOptimistic] = useOptimistic({ count, reacted });
  const { Icon, label } = KINDS[kind];
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={state.reacted}
      data-reaction={kind}
      aria-label={`Réagir : ${label} (${state.count})`}
      disabled={pending}
      className={cn(
        "h-11 min-w-11 gap-1 rounded-full border bg-card px-3 text-foreground",
        quiet &&
          "border-0 bg-transparent px-2 text-current shadow-none hover:bg-foreground/5 dark:bg-transparent",
        state.reacted && (quiet ? "text-primary" : "border-primary bg-brand-soft"),
      )}
      onClick={() =>
        startTransition(async () => {
          const next = !state.reacted;
          setOptimistic({ count: state.count + (next ? 1 : -1), reacted: next });
          const res = await toggleReaction(postId, kind);
          if (!res.ok) toast.error(res.error.message);
        })
      }
    >
      <Icon
        key={state.reacted ? "on" : "off"}
        aria-hidden
        className={cn(state.reacted && "fill-current", state.reacted && kind === "heart" && "revio-like-pop")}
      />
      {state.count > 0 && <span className="tabular-nums">{state.count}</span>}
    </Button>
  );
}
