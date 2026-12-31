"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { PublicUser } from "@/lib/contracts";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { BuddyState } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { BuddyCard } from "./buddy-card";
import { SheetGrabber } from "./sheet-grabber";

/**
 * « Ton binôme » as a pill next to the tabs (D-146): the streak at a glance, everything else in a sheet from the
 * bottom (the same card as before: duo challenge, join, cheer, meeting, propose, accept).
 */
export function BuddyPill({
  state,
  friends,
  live = [],
  openInitially = false,
}: {
  state: BuddyState;
  friends: PublicUser[];
  live?: readonly { userId: string; sessionId: string; canJoin: boolean }[];
  /** Opened from the phone notification of an invitation (/social?binome=1). */
  openInitially?: boolean;
}) {
  const [open, setOpen] = useState(openInitially);
  const { active, proposals } = state;
  const incoming = proposals.find((p) => p.incoming);
  const outgoing = proposals.find((p) => !p.incoming);
  const partnerLive = active ? live.some((l) => l.userId === active.partner.id) : false;

  let label: string;
  let content: React.ReactNode;
  let tone = "border-[1.5px] border-dashed border-primary bg-card text-brand-text";
  if (active) {
    const name = userLabel(active.partner);
    const days = active.streakDays;
    label = `Ton binôme : ${name}, ${days} jour${days > 1 ? "s" : ""} de série à deux${partnerLive ? ", révise en ce moment" : ""}`;
    tone = "bg-revio-midnight text-white";
    content = (
      <>
        <span
          aria-hidden
          className={`grid size-8 place-items-center rounded-full border-2 bg-white font-heading text-[11px] font-black text-revio-midnight ${partnerLive ? "border-revio-lime" : "border-[#bfe3d7]"}`}
        >
          {initials(active.partner)}
        </span>
        <span aria-hidden className="pr-1 font-heading text-sm font-black tabular-nums">
          🔥 {days} j
        </span>
      </>
    );
  } else if (incoming) {
    label = `Ton binôme : ${userLabel(incoming.user)} te propose un binôme`;
    tone = "bg-revio-lime text-revio-midnight";
    content = (
      <span aria-hidden className="px-1 font-heading text-sm font-bold">
        🤝 Invitation
      </span>
    );
  } else if (outgoing) {
    label = `Ton binôme : proposition envoyée à ${userLabel(outgoing.user)}`;
    content = (
      <span aria-hidden className="px-1 font-heading text-sm font-bold">
        🤝 En attente
      </span>
    );
  } else {
    label = "Ton binôme : réviser à deux";
    content = (
      <span aria-hidden className="px-1 font-heading text-sm font-bold">
        🤝 Binôme
      </span>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label={label}
        className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full py-1.5 pr-3 pl-1.5 whitespace-nowrap outline-none focus-visible:ring-4 focus-visible:ring-ring/50 ${tone}`}
      >
        {content}
        {incoming && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-[#e8664a] ring-2 ring-white"
          />
        )}
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-auto bottom-0 left-1/2 max-h-[88dvh] max-w-[min(36rem,100%)] translate-y-0 gap-3 overflow-y-auto rounded-t-[28px] rounded-b-none border-0 bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom sm:max-w-[min(36rem,100%)]"
      >
        <SheetGrabber onClose={() => setOpen(false)}>
          <div className="relative flex min-h-14 items-center justify-center">
            <span aria-hidden className="h-1.5 w-10 rounded-full bg-revio-lilac-line" />
            <DialogTitle className="sr-only">Ton binôme</DialogTitle>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="absolute top-0 right-0 grid size-11 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/50"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </SheetGrabber>
        <DialogDescription className="sr-only">
          La série à deux, le défi du jour, et proposer ou accepter un binôme.
        </DialogDescription>
        <BuddyCard state={state} friends={friends} live={live} />
      </DialogContent>
    </Dialog>
  );
}
