// Local storage helpers & useLocalStorage hook — safe even when storage is blocked
import { useState, useCallback } from "react";
import type { Visit } from "./types";

export const VISITS_KEY = "ashavaani.visits";
export const LANG_KEY = "ashavaani.lang";
export const API_KEY_KEY = "ashavaani.openrouterKey";
export const DEFAULT_OPENROUTER_KEY = (import.meta.env.VITE_OPENROUTER_API_KEY ?? "").trim();
const SEEDED_KEY = "ashavaani.seeded";

export function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked or quota exceeded — silent */
  }
}

export function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

/**
 * React hook backed by localStorage with safe fallback if storage is blocked.
 */
export function useLocalStorage<T>(key: string, initialValue: T | (() => T)) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    const fallback = typeof initialValue === "function"
      ? (initialValue as () => T)()
      : initialValue;
    return safeGet<T>(key, fallback);
  });

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue(prev => {
        const next = typeof value === "function"
          ? (value as (prev: T) => T)(prev)
          : value;
        safeSet(key, next);
        return next;
      });
    },
    [key]
  );

  const removeValue = useCallback(() => {
    safeRemove(key);
    const fallback = typeof initialValue === "function"
      ? (initialValue as () => T)()
      : initialValue;
    setStoredValue(fallback);
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue] as const;
}

// --- Legacy/imperative helpers ---
export function getVisits(): Visit[] {
  return safeGet<Visit[]>(VISITS_KEY, []);
}

export function saveVisit(visit: Visit): void {
  const visits = getVisits();
  visits.unshift(visit);
  safeSet(VISITS_KEY, visits);
}

export function deleteVisit(id: string): void {
  const visits = getVisits().filter(v => v.id !== id);
  safeSet(VISITS_KEY, visits);
}

export function replaceVisits(visits: Visit[]): void {
  safeSet(VISITS_KEY, visits);
}

export function getApiKey(): string {
  return safeGet<string>(API_KEY_KEY, DEFAULT_OPENROUTER_KEY);
}

export function isSeeded(): boolean {
  return safeGet<boolean>(SEEDED_KEY, false);
}

export function markSeeded(): void {
  safeSet(SEEDED_KEY, true);
}
