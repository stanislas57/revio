"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { userLabel } from "../domain/names";
import { unblockUser } from "../server/comment-actions";

/** Blocked people, folded away: unblocking does not make them friends again. */
export function BlockedList({ people }: { people: PublicUser[] }) {
  const [pending, startTransition] = useTransition();
  if (people.length === 0) return null;
  return (
    <details className="rounded-2xl border bg-card px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">
        Personnes bloquées ({people.length})
      </summary>
      <ul className="space-y-1 pb-3">
        {people.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-sm">{userLabel(p)}</span>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await unblockUser(p.id);
                  if (!res.ok) toast.error(res.error.message);
                })
              }
            >
              Débloquer
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
