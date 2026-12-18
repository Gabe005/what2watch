import { and, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { Ratings, Stars } from "../lib/types";
import * as schema from "./schema";

/** Any Drizzle Postgres database with our schema: Neon in the app, PGlite in tests. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<PgQueryResultHKT, typeof schema, any>;

const { ratings, watchlist } = schema;

export function isStars(value: unknown): value is Stars {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export async function getRatings(db: Db, userId: string): Promise<Ratings> {
  const rows = await db
    .select({ movieId: ratings.movieId, stars: ratings.stars })
    .from(ratings)
    .where(eq(ratings.userId, userId));
  const result: Ratings = {};
  for (const row of rows) if (isStars(row.stars)) result[row.movieId] = row.stars;
  return result;
}

/** Set a rating, or clear it with null. Rating a movie takes it off the watchlist: it's been watched. */
export async function setRating(db: Db, userId: string, movieId: number, stars: Stars | null): Promise<void> {
  if (stars === null) {
    await db.delete(ratings).where(and(eq(ratings.userId, userId), eq(ratings.movieId, movieId)));
    return;
  }
  await db
    .insert(ratings)
    .values({ userId, movieId, stars })
    .onConflictDoUpdate({
      target: [ratings.userId, ratings.movieId],
      set: { stars, updatedAt: new Date() },
    });
  await db.delete(watchlist).where(and(eq(watchlist.userId, userId), eq(watchlist.movieId, movieId)));
}

/**
 * Copy ratings made while signed out into the account.
 * Ratings already in the account win, so signing in on a second device never overwrites them.
 */
export async function importRatings(db: Db, userId: string, incoming: Ratings): Promise<Ratings> {
  const rows = Object.entries(incoming)
    .map(([id, stars]) => ({ userId, movieId: Number(id), stars }))
    .filter((r) => Number.isInteger(r.movieId) && r.movieId > 0 && isStars(r.stars));
  if (rows.length) await db.insert(ratings).values(rows).onConflictDoNothing();
  return getRatings(db, userId);
}
