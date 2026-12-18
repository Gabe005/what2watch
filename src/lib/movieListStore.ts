"use client";

import { useSyncExternalStore } from "react";

/** A set of movies with the date each was added: movie id → ISO date. */
export type MovieList = Record<number, string>;

/**
 * A per-user list of movies, kept like ratings (see ratingsStore):
 *   - signed out: this browser's localStorage, under `key`
 *   - signed in:  their account (Neon), through `endpoint`
 * On sign-in, a list kept while signed out is copied into the account through `importEndpoint`,
 * sent as { [importField]: list }.
 */
export function createMovieListStore({
  key,
  endpoint,
  importEndpoint,
  importField,
}: {
  key: string;
  endpoint: string;
  importEndpoint: string;
  importField: string;
}) {
  const EMPTY: MovieList = {};
  const listeners = new Set<() => void>();

  let mode: "local" | "account" = "local";
  let localCache: MovieList | null = null;
  let accountCache: MovieList = EMPTY;
  let accountUser: string | null = null;

  function readLocal(): MovieList {
    if (localCache) return localCache;
    try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? "{}");
      localCache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as MovieList) : {};
    } catch {
      localCache = {};
    }
    return localCache;
  }

  function writeLocal(next: MovieList) {
    localCache = next;
    localStorage.setItem(key, JSON.stringify(next));
  }

  function read(): MovieList {
    return mode === "account" ? accountCache : readLocal();
  }

  function emit() {
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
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

  function withMovie(list: MovieList, movieId: number, addedAt: string | null): MovieList {
    const next = { ...list };
    if (addedAt === null) delete next[movieId];
    else next[movieId] = addedAt;
    return next;
  }

  /** Put a movie on the list, or take it off. Saved to the account when signed in. */
  function set(movieId: number, onList: boolean) {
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
    fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId, onList }),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Saving ${endpoint} failed: ${res.status}`);
      })
      .catch(() => {
        if ((accountCache[movieId] ?? null) === addedAt) {
          accountCache = withMovie(accountCache, movieId, before);
          emit();
        }
      });
  }

  /** Take a movie off the list on this screen only, when the server has already done it. */
  function removeLocally(movieId: number) {
    if (read()[movieId] === undefined) return;
    if (mode === "local") writeLocal(withMovie(readLocal(), movieId, null));
    else accountCache = withMovie(accountCache, movieId, null);
    emit();
  }

  /** Switch to the signed-in user's account, copying in a list kept while signed out. */
  async function connect(userId: string) {
    if (mode === "account" && accountUser === userId) return;
    const local = readLocal();
    const hasLocal = Object.keys(local).length > 0;
    const res = hasLocal
      ? await fetch(importEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [importField]: local }),
        })
      : await fetch(endpoint);
    if (!res.ok) return; // keep using this browser's list
    accountCache = (await res.json()) as MovieList;
    accountUser = userId;
    mode = "account";
    if (hasLocal) writeLocal({}); // it lives in the account now
    emit();
  }

  /** Back to this browser's list after signing out. */
  function disconnect() {
    if (mode === "local") return;
    mode = "local";
    accountUser = null;
    accountCache = EMPTY;
    emit();
  }

  function useList(): MovieList {
    return useSyncExternalStore(subscribe, read, () => EMPTY);
  }

  return { set, removeLocally, connect, disconnect, useList };
}
