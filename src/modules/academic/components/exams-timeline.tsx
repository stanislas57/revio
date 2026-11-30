"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { blobRadius, cardRadius } from "@/components/revio/organic-radius";
import type { UpcomingExam } from "../domain/dashboard";
import type { ExamReadiness } from "../domain/exam-readiness";
import { formatHours } from "../domain/format";
import type { Subject } from "../domain/types";
import { deleteExam } from "../server/actions";
import { ExamAdder } from "./exam-adder";
import { FormMessage } from "./fields";
import { Readiness } from "./readiness";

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
 * examen » opens the form (kind, subject, day, optional hours); each exam can be deleted. « Prêt à X % » (D-60) is
 * revision time done over time advised, a Revio convention written under the list.
 */
export function ExamsTimeline({
  exams,
  subjects,
  today,
  readiness,
}: {
  exams: UpcomingExam[];
  subjects: Subject[];
  /** Today (ISO) in the person's time zone: the first day the calendar can pick. */
  today: string;
  /** « Prêt à X % » per exam id; an exam without an entry has none. */
  readiness: ReadonlyMap<string, ExamReadiness>;
}) {
  const [open, setOpen] = useState(false);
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

      {open && <ExamAdder subjects={subjects} today={today} onDone={() => setOpen(false)} />}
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
                      {e.startTime ? ` · ${formatHours(e.startTime, e.endTime)}` : ""}
                      {e.subjectName ? ` · ${e.subjectName}` : ""}
                    </span>
                    <Readiness value={readiness.get(e.id)} onDark={i === 0} className={look.sub} />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-revio-text-readable">
            « Prêt à » est une convention Revio : le temps révisé dans la matière (séances Focus) depuis
            l&apos;ajout de l&apos;examen, sur le temps conseillé jusqu&apos;au jour J. Il ne mesure pas ton
            niveau et le temps conseillé évolue avec tes notes et tes priorités.
          </p>
        </div>
      )}
    </section>
  );
}
