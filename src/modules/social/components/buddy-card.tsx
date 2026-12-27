"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { BuddyState } from "../contracts";
import { CHEERS, MEET_LABEL_MAX } from "../domain/buddy";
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

// D-102: the duo to come is in colour too — blush to lilac, the title in deep pink.
const FRAME =
  "flex flex-col gap-3 [border-radius:34px_26px_32px_30px/28px_34px_26px_32px] bg-[linear-gradient(150deg,#ffe3f2_0%,#ede4ff_100%)] p-5 text-left dark:bg-[linear-gradient(150deg,#3d1630_0%,#2a1f55_100%)]";

/** A soft tint per cheer (D-102), so the four gestures read as four colours. */
const CHEER_TINTS = ["bg-[#ffaedb]/35", "bg-[#ffb36b]/35", "bg-[#a9c6ff]/35", "bg-revio-lime/35"] as const;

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

/** « Encourager »: one of four emojis, once a day, never a text (D-93, D-95). */
function CheerRow({ name }: { name: string }) {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="space-y-1.5">
      <div role="group" aria-label={`Encourager ${name}`} className="flex flex-wrap items-center gap-2">
        {CHEERS.map((c, i) => (
          <button
            key={c}
            type="button"
            disabled={pending || sent !== null}
            aria-label={`Envoyer ${c} à ${name}`}
            className={`grid size-12 place-items-center rounded-full ${CHEER_TINTS[i % CHEER_TINTS.length]} text-2xl ring-1 ring-white/30 transition-transform outline-none hover:scale-110 focus-visible:ring-4 focus-visible:ring-white/60 active:scale-125 disabled:opacity-60 motion-reduce:transition-none`}
            onClick={() =>
              startTransition(async () => {
                const res = await cheerBuddy(c);
                if (!res.ok) toast.error(res.error.message);
                else {
                  setSent(res.data.sent ? c : "");
                  toast.success(
                    res.data.sent
                      ? `${name} reçoit ton encouragement.`
                      : `Tu as déjà encouragé ${name} aujourd'hui.`,
                  );
                }
              })
            }
          >
            <span aria-hidden>{c}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-sm text-[#e6e0ff]">
        {sent
          ? `Envoyé ! ${name} verra ton ${sent}. Rien n'est public.`
          : sent === ""
            ? `Tu as déjà encouragé ${name} aujourd'hui.`
            : "Un geste pour l'encourager, une fois par jour."}
      </p>
    </div>
  );
}

/** One line of « Défi du jour à deux »: the minutes out of the goal, « ✓ fait » once reached. */
function DuoBar({
  label,
  value,
  goal,
  fill = "bg-white",
}: {
  label: string;
  value: number;
  goal: number;
  /** The colour of the bar until the goal is reached (then lime). */
  fill?: string;
}) {
  const done = value >= goal;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 shrink-0 truncate">{label}</span>
      <span
        role="progressbar"
        aria-label={`${label} : ${value} min sur ${goal}`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={goal}
        className="h-3 flex-1 overflow-hidden rounded-full bg-white/20"
      >
        <span
          className={`block h-full rounded-full ${done ? "bg-revio-lime" : fill}`}
          style={{ width: `${Math.min(100, (value / goal) * 100)}%` }}
        />
      </span>
      <span className="w-16 shrink-0 text-right tabular-nums">{done ? "✓ fait" : `${value}/${goal}`}</span>
    </div>
  );
}

function Avatar({ user, ring }: { user: PublicUser; ring: string }) {
  return (
    <span
      aria-hidden
      className={`grid size-16 shrink-0 place-items-center rounded-full border-4 ${ring} bg-white font-heading text-lg font-black text-revio-midnight`}
    >
      {initials(user)}
    </span>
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
    const today = active.today;
    // The duo of the phone mockup (D-95): violet card, the streak for two, today's challenge, join or cheer.
    return (
      <section
        aria-label="Ton binôme"
        className="relative space-y-4 overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#7b2ff7_0%,#8a1fc0_55%,#a8106b_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(91,27,196,0.8)] sm:p-6"
      >
        <span aria-hidden className="absolute -bottom-16 -left-10 size-48 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-heading text-lg font-extrabold whitespace-nowrap">Ton binôme</h2>
          <span className="text-sm text-[#e6e0ff]">
            {session ? `${name} révise en ce moment.` : `Avec ${name}.`}
          </span>
        </div>
        <div className="relative grid gap-5 lg:grid-cols-[auto_1fr_minmax(16rem,auto)] lg:items-center">
          <div className="flex items-center justify-center gap-2">
            <Avatar user={me} ring="border-[#a9c6ff]" />
            <span aria-hidden className="text-3xl">
              🤝
            </span>
            <Avatar user={active.partner} ring={session ? "border-revio-lime" : "border-[#ffaedb]"} />
          </div>
          <div className="space-y-3">
            <p className="flex items-center gap-2">
              <span aria-hidden className="text-5xl">
                🔥
              </span>
              <span>
                <span className="block font-heading text-4xl font-black text-revio-lime tabular-nums">
                  {active.streakDays} jour{active.streakDays > 1 ? "s" : ""}
                </span>{" "}
                <span className="block text-sm">de série à deux</span>
              </span>
            </p>
            {today && (
              <div className="space-y-1.5 rounded-2xl bg-white/12 p-3 ring-1 ring-white/20">
                <p className="text-sm font-semibold">Défi du jour à deux : {today.goal} min chacun</p>
                <DuoBar label="Toi" value={today.mine} goal={today.goal} fill="bg-[#a9c6ff]" />
                <DuoBar label={name} value={today.partner} goal={today.goal} fill="bg-[#ffaedb]" />
              </div>
            )}
          </div>
          <div className="space-y-3">
            {session?.canJoin ? (
              <JoinButton sessionId={session.sessionId} name={name} label={`${name} révise : rejoindre`} />
            ) : (
              <Link
                href="/focus"
                className="flex min-h-12 w-full items-center justify-center rounded-full bg-revio-lime px-5 font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                Réviser maintenant
              </Link>
            )}
            {active.meeting && (
              <p className="text-center text-sm">
                <span aria-hidden>📅 </span>Rendez-vous {active.meeting.when}
                {active.meeting.label ? ` : ${active.meeting.label}` : ""}.
              </p>
            )}
            <CheerRow name={name} />
          </div>
        </div>
        <details className="relative rounded-2xl bg-white/10 px-3.5">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-white/60">
            Rendez-vous et réglages
          </summary>
          <div className="mb-3 space-y-3 rounded-2xl bg-[#f6f0ff] p-3 text-revio-midnight dark:bg-[#2a1f55] dark:text-white">
            <MeetingForm id={active.id} hasMeeting={active.meeting !== null} />
            <p className="text-xs text-revio-text-readable">
              La série compte les jours où vous avez chacun au moins 10 minutes de séances terminées ; le défi
              du jour, les minutes de séances terminées aujourd&apos;hui, jusqu&apos;à {today?.goal ?? 25}{" "}
              (conventions Revio). Vous seuls voyez cette carte.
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
      <h2 className="font-heading text-xl font-extrabold text-[#7a0b4c] dark:text-[#ffaedb]">
        <span aria-hidden>🤝 </span>Ton binôme
      </h2>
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
