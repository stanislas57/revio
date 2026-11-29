"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/lib/contracts";
import { MIN_QUERY_LENGTH, normalizeSearch, type School, type SchoolKind } from "../domain/schools";

/** Pause in typing before a search is sent. */
const DEBOUNCE_MS = 150;
const SEARCH_ERROR = "La recherche n'a pas abouti. Réessaie.";

/**
 * School search as you type: one request after a short pause (the previous one is cancelled, so an old answer
 * never replaces a newer one), and a search already made on this screen is shown again at once.
 */
export function useSchoolSearch() {
  const [results, setResults] = useState<School[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cache = useRef(new Map<string, School[]>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const request = useRef<AbortController>(undefined);

  function cancel() {
    clearTimeout(timer.current);
    request.current?.abort();
  }
  useEffect(() => cancel, []);

  function search(query: string, kind: SchoolKind | "") {
    cancel();
    setError(null);
    const words = normalizeSearch(query);
    const key = `${kind}|${words}`;
    const known = words.length < MIN_QUERY_LENGTH ? null : cache.current.get(key);
    if (known !== undefined) {
      setResults(known);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      const controller = new AbortController();
      request.current = controller;
      const params = new URLSearchParams({ q: query });
      if (kind) params.set("type", kind);
      try {
        const response = await fetch(`/profil/ecoles?${params}`, { signal: controller.signal });
        const result = (await response.json()) as ActionResult<School[]>;
        if (controller.signal.aborted) return;
        if (result.ok) {
          cache.current.set(key, result.data);
          setResults(result.data);
        } else {
          setResults(null);
          setError(result.error.message);
        }
      } catch {
        if (controller.signal.aborted) return;
        setResults(null);
        setError(SEARCH_ERROR);
      }
      setSearching(false);
    }, DEBOUNCE_MS);
  }

  return { results, searching, error, search };
}
