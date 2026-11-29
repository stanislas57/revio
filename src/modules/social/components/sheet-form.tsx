"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SHEET_MAX_CARDS, SHEET_XP_MIN_CARDS } from "../domain/sheets";
import { createSheet } from "../server/sheet-actions";

const AREA =
  "min-h-20 w-full rounded-2xl border bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

type Card = { key: number; front: string; back: string };

/** The author types the sheet: nothing is imported from their private subjects. */
export function SheetForm() {
  const [title, setTitle] = useState("");
  const [subjectLabel, setSubjectLabel] = useState("");
  const [cards, setCards] = useState<Card[]>([{ key: 1, front: "", back: "" }]);
  const [nextKey, setNextKey] = useState(2);
  const [pending, startTransition] = useTransition();
  const change = (key: number, side: "front" | "back", value: string) =>
    setCards((list) => list.map((c) => (c.key === key ? { ...c, [side]: value } : c)));

  return (
    <form
      aria-labelledby="new-sheet-title"
      className="space-y-4 rounded-3xl border bg-card p-4"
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
      <h2 id="new-sheet-title" className="font-heading text-lg font-bold">
        Nouvelle fiche
      </h2>
      <p className="text-sm text-revio-text-readable">
        Elle sera partagée avec tes amis et annoncée dans leur fil. Elle ne pourra pas être modifiée, mais tu
        pourras la supprimer. N&apos;y mets ni information personnelle ni note.
      </p>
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
      <div className="space-y-1">
        <Label htmlFor="sheet-subject">Matière (facultatif, visible par tes amis)</Label>
        <Input
          id="sheet-subject"
          value={subjectLabel}
          maxLength={40}
          onChange={(e) => setSubjectLabel(e.target.value)}
          className="min-h-11"
        />
      </div>
      <ol className="space-y-3">
        {cards.map((card, i) => (
          <li key={card.key} className="space-y-2 rounded-2xl bg-brand-soft p-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm">Carte {i + 1}</strong>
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
          className="min-h-11"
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
