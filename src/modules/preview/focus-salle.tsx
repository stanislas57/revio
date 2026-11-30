import Link from "next/link";
import { ChevronLeft, Coffee, Flame, Heart, UserPlus, Zap } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { blobRadius } from "@/components/revio/organic-radius";
import { cn } from "@/lib/utils";
import { PreviewBanner } from "./shared";

const PEOPLE = [
  { initials: "Toi", tag: "SES", me: true, at: "left-1/2 top-0 -translate-x-1/2" },
  { initials: "SA", tag: "SVT", at: "right-0 top-[16%]" },
  { initials: "LB", tag: "Maths", at: "right-0 bottom-[16%]" },
  { initials: "NK", tag: "en pause", rest: true, at: "left-1/2 bottom-0 -translate-x-1/2" },
  { initials: "MT", tag: "Anglais", at: "left-0 bottom-[16%]" },
  { initials: "CM", tag: "Philo", at: "left-0 top-[16%]" },
] as const;

const CHEERS = [
  { label: "Courage", icon: Flame },
  { label: "On tient", icon: Zap },
  { label: "Pause ?", icon: Coffee },
  { label: "Merci", icon: Heart },
] as const;

/** Mock-up of a group Focus room (D-58). Rooms do not exist yet: the people are invented and every control is switched off. */
export function PreviewFocusSalle() {
  return (
    <>
      <PageHeader title="Aperçu : salle de focus" description="Réviser en groupe, chacun sur sa matière." />
      <PreviewBanner>
        Les salles n&apos;existent pas encore : les personnes sont inventées et les boutons éteints.
      </PreviewBanner>
      <div className="mx-auto max-w-sm space-y-5 [border-radius:40px_34px_44px_36px/36px_42px_34px_40px] bg-brand-soft p-6">
        <div className="flex items-center gap-3">
          <Link
            href="/focus"
            aria-label="Retour à Focus"
            className="grid size-11 place-items-center rounded-full border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <div className="mr-auto min-w-0">
            <h2 className="font-heading text-2xl font-extrabold">Prépa bac SES</h2>
            <p className="text-xs text-revio-text-readable">
              <span aria-hidden className="mr-1.5 inline-block size-2 rounded-full bg-revio-social" />
              Salle silencieuse · 6 en focus
            </p>
          </div>
          <button
            type="button"
            disabled
            aria-label="Inviter dans la salle"
            className="grid size-11 place-items-center rounded-full bg-card text-brand-text disabled:opacity-60"
          >
            <UserPlus className="size-5" aria-hidden />
          </button>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[300px]">
          <div
            aria-hidden
            className="absolute inset-[12%] rounded-full border-2 border-dashed border-revio-lilac-line"
          />
          <div
            style={blobRadius(2)}
            className="absolute inset-[27%] grid place-items-center bg-background p-2 text-center shadow-sm"
          >
            <span>
              <span className="block text-xs text-revio-text-readable">Session commune</span>
              <span className="block font-heading text-3xl font-extrabold tabular-nums">14:30</span>
              <span className="block text-xs text-revio-text-readable">pause à 15:00</span>
            </span>
          </div>
          {PEOPLE.map((p, i) => (
            <span key={p.initials} className={cn("absolute flex flex-col items-center gap-1", p.at)}>
              <span
                style={blobRadius(i)}
                className={cn(
                  "grid size-14 place-items-center border-4 font-heading text-sm font-bold",
                  "me" in p
                    ? "border-revio-social bg-revio-midnight text-white"
                    : "border-revio-social bg-revio-blush",
                  "rest" in p && "border-revio-lilac-line opacity-90",
                )}
              >
                {p.initials}
              </span>
              <span className="rounded-full bg-background px-2 text-[11px] font-semibold">{p.tag}</span>
            </span>
          ))}
        </div>

        <div className="space-y-2">
          <h3 className="font-heading text-base font-bold">Encourager sans parler</h3>
          <div className="grid grid-cols-4 gap-2">
            {CHEERS.map((c) => (
              <button
                key={c.label}
                type="button"
                disabled
                className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-3xl bg-card px-1 text-xs font-bold disabled:opacity-60"
              >
                <c.icon className="size-5 text-brand-text" aria-hidden />
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-3xl bg-card p-4">
          <p className="flex justify-between text-sm font-bold">
            Objectif du groupe cette semaine{" "}
            <span className="font-normal text-revio-text-readable">2 h 10 / 10 h</span>
          </p>
          <div
            role="progressbar"
            aria-label="Objectif du groupe"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={22}
            className="flex h-3 overflow-hidden rounded-full bg-brand-soft"
          >
            <span className="w-[6%] bg-primary" />
            <span className="w-[8%] bg-[#a97bff]" />
            <span className="w-[8%] bg-revio-social" />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            disabled
            className="min-h-14 flex-1 rounded-full bg-revio-deep font-heading text-base font-bold text-white disabled:opacity-60"
          >
            Pause
          </button>
          <Link
            href="/focus"
            className="flex min-h-14 flex-1 items-center justify-center rounded-full border-[1.5px] border-revio-lilac-line bg-card font-heading text-base font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Quitter la salle
          </Link>
        </div>
      </div>
    </>
  );
}
