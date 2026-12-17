"use client";

import { useSyncExternalStore } from "react";
import type { Ratings, Stars } from "./types";

/**
 * Ratings saved in this browser. When Google sign-in and the Neon database arrive,
 * this store will sync to the user's account instead.
 */
// v2: movie ids became real TMDB ids, so ratings saved under v1 point at the wrong movies.
const KEY = "w2w:ratings:v2";
const EMPTY: Ratings = {};
const listeners = new Set<() => void>();
let cache: Ratings | null = null;

function read(): Ratings {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    cache = parsed && typeof parsed === "object" ? (parsed as Ratings) : {};
  } catch {
    cache = {};
  }
  return cache;
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setRating(movieId: number, stars: Stars | null) {
  const next = { ...read() };
  if (stars === null) delete next[movieId];
  else next[movieId] = stars;
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  emit();
}

export function useRatings(): Ratings {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
