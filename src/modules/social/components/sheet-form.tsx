"use client";

import { useState, useTransition } from "react";
import { PartyPopper, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { blobRadius, cardRadius } from "@/components/revio/organic-radius";
import { cn } from "@/lib/utils";
import { SHEET_MAX_CARDS, SHEET_XP_MIN_CARDS } from "../domain/sheets";
import { createSheet } from "../server/sheet-actions";

const AREA =
  "min-h-20 w-full rounded-2xl border bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Card = { key: number; front: string; back: string };

/** Tints of the cards, in turn: lilac, blush, outlined (the design's colours). */
const TINTS = ["bg-revio-lilac", "bg-revio-blush", "border-[1.5px] border-revio-lilac-line bg-card"] as const;
/** Generic school-subject labels to tap (public by design: never read from the person's own subjects). */
const SUBJECT_IDEAS = [
  "Maths",
  "Français",
  "Philosophie",
  "SVT",
  "Histoire-Géo",
  "Anglais",
  "Physique-Chimie",
  "SES",
] as const;

const OTHER = "__other__";

/** The author types the sheet: nothing is imported from their private subjects. */
export function SheetForm() {
  const [title, setTitle] = useState("");
  const [subjectLabel, setSubjectLabel] = useState("");
  const [typing, setTyping] = useState(false);
  const isIdea = (SUBJECT_IDEAS as readonly string[]).includes(subjectLabel);
  const [cards, setCards] = useState<Card[]>([{ key: 1, front: "", back: "" }]);
  const [nextKey, setNextKey] = useState(2);
  const [pending, startTransition] = useTransition();
  // A card counts when both its question and its answer are written.
  const filled = cards.filter((c) => c.front.trim() !== "" && c.back.trim() !== "").length;
  const change = (key: number, side: "front" | "back", value: string) =>
    setCards((list) => list.map((c) => (c.key === key ? { ...c, [side]: value } : c)));

  return (
    <form
      aria-labelledby="new-sheet-title"
      className="space-y-5 [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] border bg-card p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          // On success the server redirects to the sheet.
          const res = await createSheet({
            title,
            subjectLabel,
            cards: cards.map(({ front, back }) => ({ front, back })),
          });
          if (res && !res.ok) toast.error(res.error.message);
        });
      }}
    >
      <div style={cardRadius(0)} className="space-y-3 bg-[image:var(--revio-exam-gradient)] p-5 text-white">
        <h2 id="new-sheet-title" className="font-heading text-2xl font-extrabold">
          Nouvelle fiche
        </h2>
        <p className="text-sm text-white/90">
          Elle sera partagée avec tes amis et annoncée dans leur fil. Elle ne pourra pas être modifiée, mais
          tu pourras la supprimer. N&apos;y mets ni information personnelle ni note.
        </p>
        <div
          role="progressbar"
          aria-label="Cartes pour que tes amis gagnent de l'XP"
          aria-valuemin={0}
          aria-valuemax={SHEET_XP_MIN_CARDS}
          aria-valuenow={Math.min(filled, SHEET_XP_MIN_CARDS)}
          className="h-3 overflow-hidden rounded-full bg-white/30"
        >
          <div
            className="h-full rounded-full bg-revio-lime transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(Math.min(filled, SHEET_XP_MIN_CARDS) / SHEET_XP_MIN_CARDS) * 100}%` }}
          />
        </div>
        <p className="flex items-center gap-2 text-sm font-semibold" role="status">
          {filled >= SHEET_XP_MIN_CARDS ? (
            <>
              <PartyPopper className="size-4" aria-hidden /> Parfait : tes amis gagneront de l&apos;XP en la
              révisant.
            </>
          ) : (
            `Encore ${SHEET_XP_MIN_CARDS - filled} carte${SHEET_XP_MIN_CARDS - filled > 1 ? "s" : ""} complète${SHEET_XP_MIN_CARDS - filled > 1 ? "s" : ""} pour que tes amis gagnent de l'XP.`
          )}
        </p>
      </div>
      <div className="space-y-1">
        <Label htmlFor="sheet-title">Titre</Label>
        <Input
          id="sheet-title"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Les fonctions dérivées"
          className="min-h-11"
        />
      </div>
      {/* A dropdown of usual subjects (D-94), or « Autre » to type one: never read from the person's own subjects. */}
      <div className="space-y-1">
        <Label htmlFor="sheet-subject-pick">Matière (facultatif, visible par tes amis)</Label>
        <NativeSelect
          id="sheet-subject-pick"
          value={isIdea ? subjectLabel : subjectLabel === "" && !typing ? "" : OTHER}
          onChange={(e) => {
            const v = e.target.value;
            setTyping(v === OTHER);
            setSubjectLabel(v === OTHER ? "" : v);
          }}
          className="h-11 w-full"
        >
          <NativeSelectOption value="">Aucune</NativeSelectOption>
          {SUBJECT_IDEAS.map((label) => (
            <NativeSelectOption key={label} value={label}>
              {label}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={OTHER}>Autre (à écrire)</NativeSelectOption>
        </NativeSelect>
        {(typing || (!isIdea && subjectLabel !== "")) && (
          <div className="space-y-1 pt-1">
            <Label htmlFor="sheet-subject">Nom de la matière</Label>
            <Input
              id="sheet-subject"
              value={subjectLabel}
              maxLength={40}
              onChange={(e) => setSubjectLabel(e.target.value)}
              className="min-h-11"
            />
          </div>
        )}
      </div>
      <ol className="space-y-3">
        {cards.map((card, i) => (
          <li
            key={card.key}
            style={cardRadius(i + 1)}
            className={cn("space-y-2 p-4", TINTS[i % TINTS.length])}
          >
            <div className="flex items-center justify-between">
              <strong className="flex items-center gap-2 font-heading text-base">
                <span
                  aria-hidden
                  style={blobRadius(i)}
                  className="grid size-9 place-items-center bg-revio-deep text-sm text-white"
                >
                  {i + 1}
                </span>
                Carte {i + 1}
              </strong>
              {cards.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  className="size-11 p-0"
                  aria-label={`Supprimer la carte ${i + 1}`}
                  onClick={() => setCards((list) => list.filter((c) => c.key !== card.key))}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
            </div>
            <label className="block space-y-1 text-sm">
              <span>Question de la carte {i + 1}</span>
              <textarea
                value={card.front}
                maxLength={300}
                onChange={(e) => change(card.key, "front", e.target.value)}
                className={AREA}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>Réponse de la carte {i + 1}</span>
              <textarea
                value={card.back}
                maxLength={600}
                onChange={(e) => change(card.key, "back", e.target.value)}
                className={AREA}
              />
            </label>
          </li>
        ))}
      </ol>
      <p className="text-xs text-revio-text-readable">
        {cards.length} / {SHEET_MAX_CARDS} cartes. Tes amis gagnent de l&apos;XP à partir de{" "}
        {SHEET_XP_MIN_CARDS} cartes.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 border-2 border-dashed border-primary text-brand-text"
          disabled={cards.length >= SHEET_MAX_CARDS}
          onClick={() => {
            setCards((list) => [...list, { key: nextKey, front: "", back: "" }]);
            setNextKey((k) => k + 1);
          }}
        >
          <Plus aria-hidden /> Ajouter une carte
        </Button>
        <Button type="submit" className="min-h-11" disabled={pending}>
          Partager la fiche
        </Button>
      </div>
    </form>
  );
}
