// LocalStorage persistence so an in-progress match survives a refresh or a
// dropped phone at the pool hall.

import type { Match } from "./types";

const KEY = "usapl-scorekeeper:match";

export function loadMatch(): Match | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Match;
    if (!parsed || !Array.isArray(parsed.sets)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveMatch(match: Match | null): void {
  try {
    if (!match) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(match));
  } catch {
    // Storage may be unavailable (private mode, etc.) — fail silently.
  }
}

/** Small unique-ish id without pulling in a dependency. */
export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
