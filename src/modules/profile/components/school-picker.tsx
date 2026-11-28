"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  cleanSchoolName,
  CUSTOM_SCHOOL_MAX_LENGTH,
  CUSTOM_SCHOOL_MIN_LENGTH,
  describeSchool,
  MIN_QUERY_LENGTH,
  SCHOOL_KIND_LABELS,
  SCHOOL_KINDS,
  type School,
  type SchoolKind,
} from "../domain/schools";
import { saveMySchool, searchSchools } from "../server/school-actions";

/**
 * Choose the school among the lycées and higher-education establishments of France (open data, not
 * exhaustive): a kind filter, a search by name or city, a list of results, and a field to type a missing school.
 * The choice is saved only when "Enregistrer" is pressed,
 * and only the user sees it.
 */
/** What the caller saves: a listed school, a typed name, or neither. */
export type SchoolChoice = { schoolId: string | null; customSchoolName: string | null };

export function SchoolPicker({
  current,
  currentCustomName = null,
  idPrefix = "school",
  onSaved,
  onSelect,
}: {
  current: School | null;
  currentCustomName?: string | null;
  idPrefix?: string;
  /** Called after a successful save (the first-run card uses it to disappear). */
  onSaved?: () => void;
  /**
   * Selection only (the onboarding): choosing a result calls this instead of offering "Enregistrer"; the caller
   * saves the choice with the other answers.
   */
  onSelect?: (choice: SchoolChoice) => void;
}) {
  const [kind, setKind] = useState<SchoolKind | "">("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<School[] | null>(null);
  const [selected, setSelected] = useState<School | null>(current);
  const [customName, setCustomName] = useState(currentCustomName ?? "");
  const [typing, setTyping] = useState(currentCustomName !== null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [searching, startSearch] = useTransition();
  const [saving, startSave] = useTransition();
  const lastSearch = useRef(0);

  function run(nextKind: SchoolKind | "", nextQuery: string) {
    setMessage(null);
    if (nextQuery.trim().length < MIN_QUERY_LENGTH) {
      setResults(null);
      return;
    }
    const ticket = ++lastSearch.current;
    startSearch(async () => {
      const res = await searchSchools({ query: nextQuery, kind: nextKind === "" ? null : nextKind });
      if (ticket !== lastSearch.current) return; // a newer search is already running
      if (res.ok) setResults(res.data);
      else {
        setResults(null);
        setMessage({ ok: false, text: res.error.message });
      }
    });
  }

  const custom = cleanSchoolName(customName);
  const customReady = custom.length >= CUSTOM_SCHOOL_MIN_LENGTH;

  function pick(school: School) {
    setSelected(school);
    setCustomName("");
    setTyping(false);
    onSelect?.({ schoolId: school.id, customSchoolName: null });
  }

  /** Typing a name replaces the listed school; a name that is still too short is not a choice yet. */
  function type(text: string) {
    setMessage(null);
    setCustomName(text);
    const name = cleanSchoolName(text);
    if (name) setSelected(null);
    onSelect?.({
      schoolId: null,
      customSchoolName: name.length >= CUSTOM_SCHOOL_MIN_LENGTH ? name : null,
    });
  }

  function save(choice: SchoolChoice) {
    startSave(async () => {
      const res = await saveMySchool(choice);
      if (res.ok) {
        const removed = choice.schoolId === null && choice.customSchoolName === null;
        if (removed) {
          setSelected(null);
          setCustomName("");
          setTyping(false);
        }
        setMessage({ ok: true, text: removed ? "École retirée." : "École enregistrée." });
        onSaved?.();
      } else {
        setMessage({ ok: false, text: res.error.message });
      }
    });
  }

  const unchanged = (selected?.id ?? null) === (current?.id ?? null) && custom === (currentCustomName ?? "");
  // Something to save: a listed school or a long enough name (removing has its own button).
  const saveable = selected !== null || customReady;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-kind`}>Type d&apos;établissement</Label>
          <NativeSelect
            id={`${idPrefix}-kind`}
            value={kind}
            onChange={(e) => {
              const next = e.target.value as SchoolKind | "";
              setKind(next);
              run(next, query);
            }}
            className="h-11 w-full"
          >
            <option value="">Tous</option>
            {SCHOOL_KINDS.map((k) => (
              <option key={k} value={k}>
                {SCHOOL_KIND_LABELS[k]}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-query`}>Nom ou ville</Label>
          <Input
            id={`${idPrefix}-query`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              run(kind, e.target.value);
            }}
            autoComplete="off"
            maxLength={80}
            placeholder="Ex. Lycée Descartes, Lyon, Sorbonne"
            className="h-11"
          />
        </div>
      </div>

      <div aria-live="polite" className="space-y-2">
        {searching && <p className="text-sm text-muted-foreground">Recherche…</p>}
        {!searching && results !== null && results.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucun établissement trouvé. Essaie avec moins de mots, le sigle ou la ville, ou change le type. Il
            manque encore certains établissements.
          </p>
        )}
        {results !== null && results.length > 0 && (
          <ul className="max-h-72 divide-y overflow-auto rounded-lg border" aria-label="Résultats">
            {results.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => pick(s)}
                  aria-pressed={selected?.id === s.id}
                  className="flex min-h-11 w-full flex-col items-center px-3 py-2 text-center text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-muted"
                >
                  <span className="font-medium">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {SCHOOL_KIND_LABELS[s.kind]}
                    {describeSchool(s) && ` · ${describeSchool(s)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {typing ? (
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-custom`}>Nom de mon école</Label>
          <Input
            id={`${idPrefix}-custom`}
            value={customName}
            onChange={(e) => type(e.target.value)}
            autoComplete="off"
            autoFocus={currentCustomName === null}
            maxLength={CUSTOM_SCHOOL_MAX_LENGTH}
            aria-describedby={`${idPrefix}-custom-hint`}
            className="h-11"
          />
          <p id={`${idPrefix}-custom-hint`} className="text-xs text-muted-foreground">
            Au moins {CUSTOM_SCHOOL_MIN_LENGTH} caractères. Ce nom reste privé et n&apos;est pas ajouté à la
            liste.
          </p>
        </div>
      ) : (
        <Button type="button" variant="outline" className="h-11" onClick={() => setTyping(true)}>
          Mon école n&apos;est pas dans la liste
        </Button>
      )}

      <p className="text-sm">
        {selected ? (
          <>
            École choisie : <strong>{selected.name}</strong>
            {selected.city ? ` (${selected.city})` : ""}
          </>
        ) : customReady ? (
          <>
            École choisie : <strong>{custom}</strong> (saisie par toi)
          </>
        ) : (
          <span className="text-muted-foreground">Aucune école choisie.</span>
        )}
      </p>

      <div className={onSelect ? "hidden" : "flex flex-wrap items-center justify-center gap-2"}>
        <Button
          type="button"
          className="h-11"
          disabled={saving || unchanged || !saveable}
          onClick={() =>
            save(
              selected
                ? { schoolId: selected.id, customSchoolName: null }
                : { schoolId: null, customSchoolName: custom },
            )
          }
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {(current || currentCustomName) && (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={saving}
            onClick={() => save({ schoolId: null, customSchoolName: null })}
          >
            Retirer mon école
          </Button>
        )}
      </div>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={message.ok ? "text-sm" : "text-sm text-destructive"}
        >
          {message.text}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Visible par toi seul, jamais par tes amis. Sources : annuaire de l&apos;éducation, enseignement
        supérieur et Parcoursup (Licence Ouverte Etalab) ; Onisep (licence ODbL).
      </p>
    </div>
  );
}
