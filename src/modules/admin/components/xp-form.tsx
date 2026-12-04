"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { adjustUserXp } from "../server/actions";

export function XpForm({ userId }: { userId: string }) {
  const [mode, setMode] = useState<"add" | "set">("add");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // Kept until the request succeeds, so a retry of the same correction is applied once.
  const requestId = useRef<string | null>(null);

  const edited = () => {
    requestId.current = null;
    setFeedback(null);
  };

  function submit(event: React.FormEvent) {
    event.preventDefault();
    requestId.current ??= crypto.randomUUID();
    const id = requestId.current;
    startTransition(async () => {
      try {
        const result = await adjustUserXp({
          userId,
          mode,
          value: value.trim() === "" ? Number.NaN : Number(value),
          note,
          requestId: id,
        });
        if (result.ok) {
          requestId.current = null;
          setValue("");
          setNote("");
          setFeedback({ ok: true, message: result.data.message });
        } else {
          setFeedback({ ok: false, message: result.error.message });
        }
      } catch {
        setFeedback({ ok: false, message: "La demande n'a pas abouti. Réessaie." });
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-4">
      <div className="grid gap-3 md:grid-cols-[14rem_10rem_1fr]">
        <div className="space-y-2">
          <Label htmlFor="xp-mode">Action</Label>
          <NativeSelect
            id="xp-mode"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as "add" | "set");
              edited();
            }}
          >
            <option value="add">Ajouter ou retirer</option>
            <option value="set">Fixer le total</option>
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="xp-value">XP</Label>
          <Input
            id="xp-value"
            type="number"
            step={1}
            required
            placeholder={mode === "add" ? "50 ou -50" : "1200"}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              edited();
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="xp-note">Motif (facultatif)</Label>
          <Input
            id="xp-note"
            maxLength={200}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              edited();
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Modifier l'XP"}
        </Button>
        <p role="status" className={feedback?.ok === false ? "text-sm text-destructive" : "text-sm"}>
          {feedback?.message}
        </p>
      </div>
      <p className="text-xs text-muted-foreground">
        10 000 XP d&apos;écart au maximum à la fois. Le total et le niveau changent ; le classement et la
        ligue de la semaine ne bougent pas, et les trophées déjà obtenus restent.
      </p>
    </form>
  );
}
