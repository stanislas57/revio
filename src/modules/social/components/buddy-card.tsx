"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Flame, HandHeart } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { BuddyState } from "../contracts";
import { MEET_LABEL_MAX } from "../domain/buddy";
import { initials, userLabel } from "../domain/names";
import { TreeArt } from "@/modules/forest/components/tree-art";
import { cheerBuddy, endBuddy, proposeBuddy, respondBuddy, setBuddyMeeting } from "../server/buddy-actions";
import { JoinButton } from "./join-button";
import { XP_RULES } from "@/modules/gamification/domain/xp";

function useRun() {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult<null>>, done?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else done?.();
    });
  return { pending, run };
}

const FRAME =
  "flex flex-col gap-3 [border-radius:34px_26px_32px_30px/28px_34px_26px_32px] border bg-card p-5 text-left";

/** Two seedlings and a dotted path: the empty duo (decorative). */
function DuoIllustration() {
  return (
    <div aria-hidden className="flex items-end justify-center gap-3 py-1">
      <TreeArt size="sprout" seed="duo-a" className="h-24 w-auto" />
      <svg viewBox="0 0 80 12" className="mb-4 h-3 w-24">
        <path
          d="M2 6 H78"
          stroke="var(--revio-social)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="2 8"
        />
      </svg>
      <TreeArt size={null} seed="duo-b" className="h-24 w-auto opacity-60" />
    </div>
  );
}

/** « Encourager »: one tap, once a day, no text (D-93). */
function CheerButton({ name }: { name: string }) {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-11 rounded-full bg-card"
      disabled={pending || sent}
      onClick={() =>
        startTransition(async () => {
          const res = await cheerBuddy();
          if (!res.ok) toast.error(res.error.message);
          else {
            setSent(true);
            toast.success(
              res.data.sent
                ? `${name} reçoit ton encouragement.`
                : `Tu as déjà encouragé ${name} aujourd'hui.`,
            );
          }
        })
      }
    >
      <HandHeart aria-hidden />
      {sent ? "Encouragement envoyé" : "Encourager"}
    </Button>
  );
}

function Pair({ me, partner }: { me: PublicUser; partner: PublicUser }) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="grid size-12 shrink-0 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] border-[3px] border-primary bg-revio-lilac text-sm font-bold text-foreground"
      >
        {initials(me)}
      </span>
      <svg aria-hidden viewBox="0 0 120 20" className="h-5 grow">
        <path
          d="M0 10 C 20 0, 30 20, 50 10 S 90 0, 120 10"
          fill="none"
          stroke="var(--revio-social)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span
        aria-hidden
        className="grid size-12 shrink-0 place-items-center [border-radius:45%_55%_48%_52%/54%_46%_54%_46%] border-[3px] border-revio-social bg-revio-blush text-sm font-bold text-foreground"
      >
        {initials(partner)}
      </span>
    </div>
  );
}

/** The next meeting: a date, a time and a few words, seen by the two only. */
function MeetingForm({ id, hasMeeting }: { id: string; hasMeeting: boolean }) {
  const { pending, run } = useRun();
  const [when, setWhen] = useState("");
  const [label, setLabel] = useState("");
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        // The field holds a local date and time: the browser turns it into an exact instant.
        const at = when ? new Date(when).toISOString() : "";
        run(
          () => setBuddyMeeting(id, { at, label }),
          () => {
            setWhen("");
            setLabel("");
          },
        );
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="meet-at">Date et heure</Label>
        <Input
          id="meet-at"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="meet-label">Sur quoi (facultatif)</Label>
        <Input
          id="meet-label"
          value={label}
          maxLength={MEET_LABEL_MAX}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Ex. Chimie"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="min-h-11" disabled={pending || !when}>
          Fixer le rendez-vous
        </Button>
        {hasMeeting && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={pending}
            onClick={() => run(() => setBuddyMeeting(id, null))}
          >
            Retirer
          </Button>
        )}
      </div>
    </form>
  );
}

/** « Ton binôme »: the streak for two, or how to find one. */
export function BuddyCard({
  state,
  friends,
  live = [],
}: {
  state: BuddyState;
  friends: PublicUser[];
  /** Friends currently in a shared session: the buddy can be joined from here. */
  live?: readonly { userId: string; sessionId: string; canJoin: boolean }[];
}) {
  const { pending, run } = useRun();
  const [choice, setChoice] = useState("");
  const { active, proposals, me } = state;
  const incoming = proposals.filter((p) => p.incoming);
  const outgoing = proposals.find((p) => !p.incoming);
  const asked = new Set(proposals.map((p) => p.user.id));
  const candidates = friends.filter((f) => !asked.has(f.id));

  if (active) {
    const name = userLabel(active.partner);
    const session = live.find((l) => l.userId === active.partner.id);
    return (
      <section aria-label="Ton binôme" className={`${FRAME} bg-linear-to-br from-revio-blush/70 to-card`}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-heading text-xl font-extrabold">Ton binôme</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-[13px] font-bold text-revio-social-text">
            <Flame aria-hidden className="size-4" />
            Série à deux · {active.streakDays} j
          </span>
        </div>
        <Pair me={me} partner={active.partner} />
        <p className="text-sm text-revio-text-readable">
          {session ? `${name} révise en ce moment.` : `Avec ${name}.`}
          {active.meeting && (
            <>
              {" "}
              Rendez-vous {active.meeting.when}
              {active.meeting.label ? ` : ${active.meeting.label}` : ""}.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {session?.canJoin ? (
            <span className="inline-flex items-center gap-2 text-sm font-bold">
              <JoinButton sessionId={session.sessionId} name={name} />
              Rejoindre
            </span>
          ) : (
            <Button asChild className="min-h-11 rounded-full bg-revio-deep px-5 text-white">
              <Link href="/focus">Réviser maintenant</Link>
            </Button>
          )}
          <CheerButton name={name} />
        </div>
        <details className="rounded-2xl bg-brand-soft px-3.5">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">
            Rendez-vous et réglages
          </summary>
          <div className="space-y-3 pb-3">
            <MeetingForm id={active.id} hasMeeting={active.meeting !== null} />
            <p className="text-xs text-revio-text-readable">
              La série compte les jours où vous avez chacun au moins 10 minutes de séances terminées
              (convention Revio).
            </p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Arrêter le binôme avec ${name} ? La série à deux sera perdue.`))
                  run(() => endBuddy(active.id));
              }}
            >
              Arrêter le binôme
            </Button>
          </div>
        </details>
      </section>
    );
  }

  return (
    <section aria-label="Ton binôme" className={FRAME}>
      <h2 className="font-heading text-xl font-extrabold">Ton binôme</h2>
      <DuoIllustration />
      <p className="text-sm text-revio-text-readable">
        Révise à deux : chaque jour où vous faites tous les deux au moins {XP_RULES.streakDayMinutes} minutes,
        votre série commune grandit.
      </p>
      {incoming.map((p) => (
        <div key={p.id} className="space-y-2">
          <p className="text-sm">
            <strong>{userLabel(p.user)}</strong> te propose un binôme. Chacun saura quels jours l&apos;autre a
            validé, même avec des séances privées.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="min-h-11"
              disabled={pending}
              onClick={() => run(() => respondBuddy(p.id, true))}
            >
              Accepter le binôme
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => run(() => respondBuddy(p.id, false))}
            >
              Refuser
            </Button>
          </div>
        </div>
      ))}
      {outgoing ? (
        <div className="space-y-2">
          <p className="text-sm text-revio-text-readable">
            Proposition envoyée à {userLabel(outgoing.user)}.
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            disabled={pending}
            onClick={() => run(() => endBuddy(outgoing.id))}
          >
            Annuler la proposition
          </Button>
        </div>
      ) : candidates.length > 0 ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (choice)
              run(
                () => proposeBuddy(choice),
                () => setChoice(""),
              );
          }}
        >
          <Label htmlFor="buddy-friend">Proposer un binôme à un ami</Label>
          <NativeSelect
            id="buddy-friend"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            className="h-11 w-full"
          >
            <NativeSelectOption value="">Choisis un ami</NativeSelectOption>
            {candidates.map((f) => (
              <NativeSelectOption key={f.id} value={f.id}>
                {userLabel(f)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <p className="text-xs text-revio-text-readable">
            Chacun saura quels jours l&apos;autre a validé, même avec des séances privées.
          </p>
          <Button type="submit" className="min-h-11" disabled={pending || !choice}>
            Proposer
          </Button>
        </form>
      ) : (
        incoming.length === 0 && (
          <Button asChild variant="outline" className="min-h-11 self-start rounded-full">
            <Link href="#ajouter-ami">Ajoute d&apos;abord un ami</Link>
          </Button>
        )
      )}
    </section>
  );
}
