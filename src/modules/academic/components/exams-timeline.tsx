"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { blobRadius, cardRadius } from "@/components/revio/organic-radius";
import type { UpcomingExam } from "../domain/dashboard";
import type { Subject } from "../domain/types";
import { addExam, deleteExam } from "../server/actions";
import { Field, FormMessage } from "./fields";
import { ReadinessMock } from "./soon";

const weekday = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const dateLabel = (iso: string) => {
  const s = weekday.format(new Date(`${iso}T00:00:00Z`));
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
};

/** The look of the n-th exam: Deep Violet and gradient blob first, then lilac, blush and a magenta ring. */
const LOOKS = [
  {
    blob: "bg-[image:var(--revio-exam-gradient)] text-white",
    card: "bg-revio-deep text-white",
    sub: "text-revio-deep-text",
  },
  {
    blob: "bg-revio-lilac text-foreground",
    card: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
    sub: "text-revio-text-readable",
  },
  {
    blob: "bg-revio-blush text-foreground",
    card: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
    sub: "text-revio-text-readable",
  },
  {
    blob: "border-2 border-revio-social bg-card text-foreground",
    card: "bg-revio-social-soft text-foreground",
    sub: "text-revio-text-readable",
  },
] as const;

/**
 * « Examens à venir » as in the design: a wavy line with a blob « J-n » per exam and a card under each. « Ajouter un
 * examen » opens the form (title, date, subject); each exam can be deleted. The design's « Prêt à 70 % » and the hours
 * are not here: Revio does not measure how ready someone is, and an exam has no hour yet.
 */
export function ExamsTimeline({ exams, subjects }: { exams: UpcomingExam[]; subjects: Subject[] }) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section
      id="examens"
      aria-labelledby="examens-titre"
      className="flex flex-col gap-3.5 [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] border bg-card px-[22px] py-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="examens-titre" className="font-heading text-[22px] font-bold">
          Examens à venir
        </h2>
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls="exam-form"
          onClick={() => setOpen((v) => !v)}
          className="min-h-11 [border-radius:22px_16px_20px_18px] border-2 border-dashed border-primary px-4 text-[13px] font-semibold text-brand-text"
        >
          <Plus aria-hidden /> Ajouter un examen
        </Button>
      </div>

      {open && (
        <form
          id="exam-form"
          className="grid gap-3 [border-radius:28px_22px_30px_24px/24px_30px_22px_28px] bg-brand-soft p-4 sm:grid-cols-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            const form = ev.currentTarget;
            const f = new FormData(form);
            const subjectId = String(f.get("subjectId") ?? "");
            start(async () => {
              const res = await addExam({
                title: String(f.get("title") ?? ""),
                examOn: String(f.get("examOn") ?? ""),
                subjectId: subjectId === "" ? null : subjectId,
              });
              if (res.ok) {
                setErrors({});
                setMessage(null);
                form.reset();
                setOpen(false);
              } else {
                setErrors(res.error.fields ?? {});
                setMessage(res.error.fields ? null : res.error.message);
              }
            });
          }}
        >
          <Field id="title" label="Examen" maxLength={120} required error={errors.title} />
          <Field id="examOn" label="Date" type="date" required error={errors.examOn} />
          <div className="space-y-1.5">
            <Label htmlFor="subjectId">Matière (facultatif)</Label>
            <NativeSelect id="subjectId" name="subjectId" className="w-full" defaultValue="">
              <option value="">—</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="sm:col-span-3">
            <Button type="submit" disabled={pending} className="min-h-11">
              Ajouter l&apos;examen
            </Button>
          </div>
        </form>
      )}
      <FormMessage text={message} />

      {exams.length === 0 ? (
        <p className="text-sm text-revio-text-readable">Aucun examen à venir.</p>
      ) : (
        <div className="relative">
          <svg
            aria-hidden
            viewBox="0 0 1000 40"
            preserveAspectRatio="none"
            className="absolute top-5 left-0 hidden h-8 w-full md:block"
          >
            <path
              d="M 0 20 C 120 4, 220 36, 340 20 S 560 4, 680 20 S 880 36, 1000 18"
              fill="none"
              stroke="var(--revio-lilac)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
          <ol className="relative grid gap-3.5 md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
            {exams.slice(0, 8).map((e, i) => {
              const look = LOOKS[Math.min(i, LOOKS.length - 1)]!;
              return (
                <li key={e.id} className="flex gap-3 md:flex-col md:gap-2.5">
                  <span
                    aria-hidden
                    style={blobRadius(i)}
                    className={cn(
                      "flex size-[60px] shrink-0 flex-col items-center justify-center leading-none",
                      look.blob,
                    )}
                  >
                    <span className="text-[10px]">J-</span>
                    <strong className="font-heading text-[22px] font-bold">{e.inDays}</strong>
                  </span>
                  <div
                    style={cardRadius(i)}
                    className={cn("flex min-w-0 grow flex-col gap-1.5 p-3.5 text-left", look.card)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <strong className="font-heading text-base font-bold break-words">
                        <span className="sr-only">
                          {e.inDays === 0
                            ? "Aujourd'hui"
                            : e.inDays === 1
                              ? "Demain"
                              : `Dans ${e.inDays} jours`}{" "}
                          :{" "}
                        </span>
                        {e.title}
                      </strong>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="-mt-1 -mr-1.5 size-11 shrink-0 hover:bg-white/15"
                        aria-label={`Supprimer l'examen ${e.title}`}
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const res = await deleteExam(e.id);
                            setMessage(res.ok ? null : res.error.message);
                          })
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <span className={cn("text-xs", look.sub)}>
                      {dateLabel(e.examOn)}
                      {e.subjectName ? ` · ${e.subjectName}` : ""}
                    </span>
                    <ReadinessMock onDark={i === 0} className={look.sub} />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
