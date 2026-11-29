"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";

const DURATIONS = [
  { value: "", label: "Chrono libre" },
  { value: "25", label: "25 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 h" },
  { value: "90", label: "1 h 30" },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * One subject as a small square (80 px) with the typography of the site's cards (Space Grotesk, bold). A native radio
 * inside a label: the form reads it as before (`subjectId`), the keyboard and screen readers know it. The colour of the
 * subject is a small dot; the name is always written, never the colour alone.
 */
function SubjectSquare({
  value,
  name,
  color,
  defaultChecked,
  children,
}: {
  value: string;
  name: string;
  color?: string | null;
  defaultChecked?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <label className="relative block size-20 cursor-pointer" title={name}>
      <input
        type="radio"
        name="subjectId"
        value={value}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span
        className={cn(
          "flex size-full flex-col justify-between gap-1 [border-radius:20px_16px_22px_18px/18px_22px_16px_20px] border-[1.5px] border-revio-lilac-line bg-card p-2 text-left transition-colors",
          "peer-checked:border-transparent peer-checked:bg-revio-deep peer-checked:text-white",
          "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
        )}
      >
        {children ?? (
          <span
            aria-hidden
            className="size-2.5 rounded-full border border-black/10"
            style={{ backgroundColor: color && HEX.test(color) ? color : "var(--revio-lilac)" }}
          />
        )}
        <span className="line-clamp-3 font-heading text-xs leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto">
          {name}
        </span>
      </span>
    </label>
  );
}

/** Preparation screen: subject (optional), duration (free or countdown) and sharing. */
export function StartSessionForm({
  subjects,
  defaultShare = true,
}: {
  subjects: SubjectRef[];
  /** Initial state of the sharing box (the user's default visibility). */
  defaultShare?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Card id="nouvelle-seance" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>Nouvelle séance</CardTitle>
        <CardDescription>Choisis la durée et lance le chrono. 1 minute = 1 XP.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const planned = String(form.get("plannedMinutes") ?? "");
            const subjectId = String(form.get("subjectId") ?? "");
            startTransition(async () => {
              const res = await startSession({
                mode: planned ? "countdown" : "free",
                plannedMinutes: planned ? Number(planned) : undefined,
                visibility: form.get("share") === "on" ? "friends" : "private",
                subjectId: subjectId || undefined,
              });
              setError(res.ok ? null : res.error.message);
              // The server action does not revalidate the page: show the running session.
              if (res.ok) router.refresh();
            });
          }}
        >
          {subjects.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Matière</legend>
              {/* Small equal squares, left aligned, to see every subject at a glance (the subject is optional). */}
              <div className="grid grid-cols-[repeat(auto-fill,80px)] gap-2">
                <SubjectSquare value="" name="Aucune matière" defaultChecked>
                  <Ban className="size-4 opacity-70" aria-hidden />
                </SubjectSquare>
                {subjects.map((s) => (
                  <SubjectSquare key={s.id} value={s.id} name={s.name} color={s.color} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Ta matière reste privée : tes amis ne la voient que si tu l&apos;autorises dans tes réglages.
              </p>
            </fieldset>
          )}

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Durée</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {DURATIONS.map((d, i) => (
                <label
                  key={d.value}
                  className="flex min-h-11 cursor-pointer items-center justify-center [border-radius:20px_16px_22px_18px/18px_22px_16px_20px] border-[1.5px] border-revio-lilac-line px-2 text-center font-heading text-sm font-bold has-checked:border-transparent has-checked:bg-revio-deep has-checked:text-white has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                >
                  <input
                    type="radio"
                    name="plannedMinutes"
                    value={d.value}
                    defaultChecked={i === 0}
                    className="sr-only"
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="mx-auto flex min-h-11 max-w-md items-start justify-center gap-3 text-center text-sm">
            <input
              type="checkbox"
              name="share"
              defaultChecked={defaultShare}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              Partager avec mes amis
              <span className="block text-xs text-muted-foreground">
                Ils te verront « en révision » puis la séance apparaîtra dans leur fil. Jamais tes notes.
              </span>
            </span>
          </label>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="min-h-11 w-full" disabled={pending}>
            <Play aria-hidden />
            {pending ? "Démarrage…" : "Démarrer"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
