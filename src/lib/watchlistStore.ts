"use client";

import { useSyncExternalStore } from "react";
import type { Watchlist } from "./types";

/**
 * The movies the user wants to watch, kept like ratings (see ratingsStore):
 *   - signed out: this browser's localStorage
 *   - signed in:  their account (Neon), through /api/watchlist
 * On sign-in, a watchlist kept while signed out is copied into the account.
 */

const KEY = "w2w:watchlist:v1";
const EMPTY: Watchlist = {};
const listeners = new Set<() => void>();

let mode: "local" | "account" = "local";
let localCache: Watchlist | null = null;
let accountCache: Watchlist = EMPTY;
let accountUser: string | null = null;

function readLocal(): Watchlist {
  if (localCache) return localCache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    localCache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Watchlist) : {};
  } catch {
    localCache = {};
  }
  return localCache;
}

function writeLocal(next: Watchlist) {
  localCache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
}

function read(): Watchlist {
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

function withMovie(list: Watchlist, movieId: number, addedAt: string | null): Watchlist {
  const next = { ...list };
  if (addedAt === null) delete next[movieId];
  else next[movieId] = addedAt;
  return next;
}

/** Add a movie to the watchlist, or take it off. */
export function setOnWatchlist(movieId: number, onList: boolean) {
  const current = read();
  if (onList === (current[movieId] !== undefined)) return;
  const addedAt = onList ? new Date().toISOString() : null;

  if (mode === "local") {
    writeLocal(withMovie(readLocal(), movieId, addedAt));
    emit();
    return;
  }

  // Show the change right away; undo it if the server says no.
  const before = accountCache[movieId] ?? null;
  accountCache = withMovie(accountCache, movieId, addedAt);
  emit();
  fetch("/api/watchlist", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ movieId, onList }),
  })
    .then((res) => {
      if (!res.ok) throw new Error(`Saving watchlist failed: ${res.status}`);
    })
    .catch(() => {
      if ((accountCache[movieId] ?? null) === addedAt) {
        accountCache = withMovie(accountCache, movieId, before);
        emit();
      }
    });
}

/**
 * A movie was rated, so it's been watched: take it off the list on this screen.
 * The server already does the same when it saves the rating.
 */
export function markWatched(movieId: number) {
  if (read()[movieId] === undefined) return;
  if (mode === "local") writeLocal(withMovie(readLocal(), movieId, null));
  else accountCache = withMovie(accountCache, movieId, null);
  emit();
}

/** Switch to the signed-in user's account, copying in a watchlist kept while signed out. */
export async function connectWatchlist(userId: string) {
  if (mode === "account" && accountUser === userId) return;
  const local = readLocal();
  const hasLocal = Object.keys(local).length > 0;
  const res = hasLocal
    ? await fetch("/api/watchlist/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ watchlist: local }),
      })
    : await fetch("/api/watchlist");
  if (!res.ok) return; // keep using this browser's watchlist
  accountCache = (await res.json()) as Watchlist;
  accountUser = userId;
  mode = "account";
  if (hasLocal) writeLocal({}); // it lives in the account now
  emit();
}

/** Back to this browser's watchlist after signing out. */
export function disconnectWatchlist() {
  if (mode === "local") return;
  mode = "local";
  accountUser = null;
  accountCache = EMPTY;
  emit();
}

export function useWatchlist(): Watchlist {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
