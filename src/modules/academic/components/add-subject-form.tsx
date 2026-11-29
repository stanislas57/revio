"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { formatCoefficient, parseDecimal } from "../domain/format";
import { SUBJECT_KINDS, SUBJECT_KIND_LABELS, type SubjectKind } from "../domain/types";
import { addExam, addSubject } from "../server/actions";
import { FormMessage } from "./fields";

/** The four colours of the design for a subject in the timetable (the agenda paints its classes with them). */
export const SUBJECT_COLOURS = [
  { hex: "#E4D4FF", name: "Lilas", swatch: "bg-[#e4d4ff]" },
  { hex: "#FDE4F2", name: "Rose", swatch: "bg-[#fde4f2]" },
  { hex: "#FFFFFF", name: "Blanc", swatch: "bg-white border-[1.5px] border-revio-lilac-line" },
  { hex: "#C9B0F8", name: "Violet clair", swatch: "bg-[#c9b0f8]" },
] as const;

/**
 * « Ajouter une matière » as in the design: name, type (specialty / common core / option), coefficient with − and +,
 * the colour of its classes in the timetable, a goal average and, if known, its next exam. Only the name and the
 * coefficient are required; what is left empty stays unset (never guessed). The exam, when given, is created too.
 */
export function AddSubjectForm() {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<SubjectKind | null>(null);
  const [coef, setCoef] = useState("1");
  const [colour, setColour] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [examOn, setExamOn] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const coefValue = parseDecimal(coef);
  const bump = (d: number) =>
    setCoef(formatCoefficient(Math.min(100, Math.max(0, (Number.isNaN(coefValue) ? 1 : coefValue) + d))));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (Number.isNaN(coefValue)) return setErrors({ coefficient: "Coefficient invalide." });
        setAdded(null);
        start(async () => {
          const res = await addSubject({
            name,
            coefficient: coefValue,
            kind,
            color: colour,
            targetAverage: target,
          });
          if (!res.ok) {
            setErrors(res.error.fields ?? {});
            return setMessage(res.error.fields ? null : res.error.message);
          }
          let note = "";
          if (examOn !== "") {
            const exam = await addExam({ title: `Examen de ${name.trim()}`, examOn, subjectId: res.data.id });
            if (!exam.ok) note = ` L'examen n'a pas pu être ajouté : ${exam.error.message}`;
          }
          setErrors({});
          setMessage(null);
          setAdded(`Matière ajoutée.${note}`);
          setName("");
          setKind(null);
          setCoef("1");
          setColour(null);
          setTarget(null);
          setExamOn("");
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="subject-name">Nom de la matière</Label>
        <Input
          id="subject-name"
          value={name}
          maxLength={80}
          required
          onChange={(e) => setName(e.target.value)}
          aria-invalid={errors.name ? true : undefined}
          className="h-12 [border-radius:18px_16px_20px_16px] border-2 border-primary"
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Type (facultatif)</legend>
        <div className="flex [border-radius:26px_20px_24px_22px] bg-brand-soft p-1">
          {SUBJECT_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(kind === k ? null : k)}
              className={cn(
                "min-h-11 flex-1 px-2 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                kind === k
                  ? "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px] bg-revio-deep text-white"
                  : "rounded-full text-revio-text-readable",
              )}
            >
              {SUBJECT_KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Label htmlFor="subject-coef">Coefficient</Label>
          <p className="text-xs text-revio-text-readable">0 = affichée, sans effet sur la moyenne</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="rounded-full"
            aria-label="Diminuer le coefficient"
            onClick={() => bump(-1)}
          >
            <Minus aria-hidden />
          </Button>
          <Input
            id="subject-coef"
            value={coef}
            inputMode="decimal"
            onChange={(e) => setCoef(e.target.value)}
            aria-invalid={errors.coefficient ? true : undefined}
            className="h-11 w-16 text-center font-heading text-lg font-bold"
          />
          <Button
            type="button"
            size="icon-lg"
            className="rounded-full"
            aria-label="Augmenter le coefficient"
            onClick={() => bump(1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        {errors.coefficient && <p className="w-full text-sm text-destructive">{errors.coefficient}</p>}
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Couleur dans l&apos;emploi du temps (facultatif)</legend>
        <div className="flex gap-3">
          {SUBJECT_COLOURS.map((c) => (
            <button
              key={c.hex}
              type="button"
              aria-pressed={colour === c.hex}
              aria-label={c.name}
              onClick={() => setColour(colour === c.hex ? null : c.hex)}
              className={cn(
                "size-11 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                c.swatch,
                colour === c.hex && "ring-[3px] ring-revio-deep ring-offset-2 ring-offset-background",
              )}
            />
          ))}
        </div>
      </fieldset>

      <div className="space-y-1">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="subject-target">Objectif de moyenne (facultatif)</Label>
          <span className="font-heading text-lg font-bold text-brand-text tabular-nums">
            {target === null ? "Aucun" : `${String(target).replace(".", ",")} /20`}
          </span>
        </div>
        <input
          id="subject-target"
          type="range"
          min={0}
          max={20}
          step={0.5}
          value={target ?? 14}
          onChange={(e) => setTarget(Number(e.target.value))}
          aria-valuetext={target === null ? "Aucun objectif" : `${target} sur 20`}
          className="h-11 w-full accent-primary"
        />
        {target !== null && (
          <button
            type="button"
            onClick={() => setTarget(null)}
            className="min-h-11 rounded text-xs font-semibold text-brand-text underline underline-offset-4"
          >
            Retirer l&apos;objectif
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subject-exam">
          Prochain examen <span className="font-normal text-revio-text-readable">(facultatif)</span>
        </Label>
        <Input
          id="subject-exam"
          type="date"
          value={examOn}
          onChange={(e) => setExamOn(e.target.value)}
          className="h-12"
        />
        {errors.examOn && <p className="text-sm text-destructive">{errors.examOn}</p>}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="min-h-12 w-full [border-radius:18px_26px_20px_24px]"
      >
        {pending ? "Enregistrement…" : "Enregistrer la matière"}
      </Button>
      <FormMessage text={message} />
      {added && (
        <p role="status" className="text-sm">
          {added}{" "}
          <Link href="/notes/matieres" className="font-semibold text-brand-text underline underline-offset-4">
            Voir mes matières
          </Link>
        </p>
      )}
    </form>
  );
}
