import { and, eq, inArray } from "drizzle-orm";
import type { Watchlist } from "../lib/types";
import type { Db } from "./ratings";
import * as schema from "./schema";

const { watchlist, ratings } = schema;

export const isMovieId = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

export async function getWatchlist(db: Db, userId: string): Promise<Watchlist> {
  const rows = await db
    .select({ movieId: watchlist.movieId, addedAt: watchlist.addedAt })
    .from(watchlist)
    .where(eq(watchlist.userId, userId));
  return Object.fromEntries(rows.map((row) => [row.movieId, row.addedAt.toISOString()]));
}

/** Add a movie to the watchlist (keeping its first added date), or take it off. */
export async function setOnWatchlist(db: Db, userId: string, movieId: number, onList: boolean): Promise<void> {
  if (!onList) {
    await db.delete(watchlist).where(and(eq(watchlist.userId, userId), eq(watchlist.movieId, movieId)));
    return;
  }
  await db.insert(watchlist).values({ userId, movieId }).onConflictDoNothing();
}

/**
 * Copy a watchlist kept while signed out into the account. Movies already on it keep their date,
 * and movies the account has already rated are skipped: they've been watched.
 */
export async function importWatchlist(db: Db, userId: string, incoming: Watchlist): Promise<Watchlist> {
  const entries = Object.entries(incoming)
    .map(([id, addedAt]) => ({ movieId: Number(id), addedAt: new Date(addedAt) }))
    .filter((e) => isMovieId(e.movieId))
    .map((e) => ({ ...e, addedAt: Number.isNaN(e.addedAt.getTime()) ? new Date() : e.addedAt }));
  if (entries.length) {
    const rated = await db
      .select({ movieId: ratings.movieId })
      .from(ratings)
      .where(and(eq(ratings.userId, userId), inArray(ratings.movieId, entries.map((e) => e.movieId))));
    const ratedIds = new Set(rated.map((r) => r.movieId));
    const rows = entries.filter((e) => !ratedIds.has(e.movieId)).map((e) => ({ userId, ...e }));
    if (rows.length) await db.insert(watchlist).values(rows).onConflictDoNothing();
  }
  return getWatchlist(db, userId);
}
