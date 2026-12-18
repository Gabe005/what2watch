"use client";

import { useSyncExternalStore } from "react";
import type { Ratings, Stars } from "./types";
import { markWatched } from "./watchlistStore";

/**
 * The user's ratings, in one of two places:
 *   - signed out: this browser's localStorage
 *   - signed in:  their account (Neon), through /api/ratings
 * On sign-in, ratings made while signed out are copied into the account.
 */

// v2: movie ids became real TMDB ids, so ratings saved under v1 point at the wrong movies.
const KEY = "w2w:ratings:v2";
const EMPTY: Ratings = {};
const listeners = new Set<() => void>();

let mode: "local" | "account" = "local";
let localCache: Ratings | null = null;
let accountCache: Ratings = EMPTY;
let accountUser: string | null = null;

function readLocal(): Ratings {
  if (localCache) return localCache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    localCache = parsed && typeof parsed === "object" ? (parsed as Ratings) : {};
  } catch {
    localCache = {};
  }
  return localCache;
}

function writeLocal(next: Ratings) {
  localCache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
}

function read(): Ratings {
  return mode === "account" ? accountCache : readLocal();
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      localCache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function withRating(ratings: Ratings, movieId: number, stars: Stars | null): Ratings {
  const next = { ...ratings };
  if (stars === null) delete next[movieId];
  else next[movieId] = stars;
  return next;
}

export function setRating(movieId: number, stars: Stars | null) {
  if (stars !== null) markWatched(movieId);
  if (mode === "local") {
    writeLocal(withRating(readLocal(), movieId, stars));
    emit();
    return;
  }

  // Show the change right away; undo it if the server says no.
  const before = accountCache;
  if (ratingError?.movieId === movieId) ratingError = null;
  accountCache = withRating(accountCache, movieId, stars);
  emit();
  fetch("/api/ratings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ movieId, stars }),
  })
    .then(async (res) => {
      if (res.ok) return;
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? "Couldn’t save your rating. Try again.");
    })
    .catch((e: Error) => {
      if (accountCache[movieId] === (stars ?? undefined)) {
        accountCache = withRating(accountCache, movieId, before[movieId] ?? null);
      }
      ratingError = { movieId, message: e.message };
      emit();
    });
}

/** Why the last rating change didn't save, such as removing the rating behind a review. */
let ratingError: { movieId: number; message: string } | null = null;

export function useRatingError(movieId: number): string | null {
  const error = useSyncExternalStore(subscribe, () => ratingError, () => null);
  return error?.movieId === movieId ? error.message : null;
}

/** Switch to the signed-in user's account, copying in any ratings made while signed out. */
export async function connectAccount(userId: string) {
  if (mode === "account" && accountUser === userId) return;
  const local = readLocal();
  const hasLocal = Object.keys(local).length > 0;
  const res = hasLocal
    ? await fetch("/api/ratings/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratings: local }),
      })
    : await fetch("/api/ratings");
  if (!res.ok) return; // keep using this browser's ratings
  accountCache = (await res.json()) as Ratings;
  accountUser = userId;
  mode = "account";
  if (hasLocal) writeLocal({}); // they live in the account now
  emit();
}

/** Back to this browser's ratings after signing out. */
export function disconnectAccount() {
  if (mode === "local") return;
  mode = "local";
  accountUser = null;
  accountCache = EMPTY;
  emit();
}

export function useRatings(): Ratings {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
