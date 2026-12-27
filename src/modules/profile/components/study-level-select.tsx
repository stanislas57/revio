"use client";

import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { STUDY_LEVELS, STUDY_LEVEL_LABELS, type StudyLevel } from "../domain/education";

/** The study level in a dropdown (D-94: eight choices is a long list); each option says what it covers. */
export function StudyLevelSelect({
  id,
  label,
  description,
  value,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  value: StudyLevel | null;
  onChange: (v: StudyLevel | null) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-base font-bold">
        {label}
      </Label>
      {description && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      <NativeSelect
        id={id}
        aria-describedby={description ? `${id}-hint` : undefined}
        value={value ?? ""}
        onChange={(e) => onChange(STUDY_LEVELS.find((l) => l === e.target.value) ?? null)}
        className="h-12 w-full text-base"
      >
        <NativeSelectOption value="">Choisis ton année</NativeSelectOption>
        {STUDY_LEVELS.map((l) => (
          <NativeSelectOption key={l} value={l}>
            {STUDY_LEVEL_LABELS[l].label} ({STUDY_LEVEL_LABELS[l].hint})
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
