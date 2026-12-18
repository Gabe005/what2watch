import { and, eq } from "drizzle-orm";
import type { NotInterested } from "../lib/types";
import type { Db } from "./ratings";
import * as schema from "./schema";
import { isMovieId } from "./watchlist";

const { notInterested } = schema;

export async function getNotInterested(db: Db, userId: string): Promise<NotInterested> {
  const rows = await db
    .select({ movieId: notInterested.movieId, addedAt: notInterested.addedAt })
    .from(notInterested)
    .where(eq(notInterested.userId, userId));
  return Object.fromEntries(rows.map((row) => [row.movieId, row.addedAt.toISOString()]));
}

/** Hide a movie from recommendations (keeping the date it was first hidden), or show it again. */
export async function setNotInterested(db: Db, userId: string, movieId: number, hidden: boolean): Promise<void> {
  if (!hidden) {
    await db
      .delete(notInterested)
      .where(and(eq(notInterested.userId, userId), eq(notInterested.movieId, movieId)));
    return;
  }
  await db.insert(notInterested).values({ userId, movieId }).onConflictDoNothing();
}

/** Copy movies hidden while signed out into the account. Movies already hidden keep their date. */
export async function importNotInterested(db: Db, userId: string, incoming: NotInterested): Promise<NotInterested> {
  const rows = Object.entries(incoming)
    .map(([id, addedAt]) => ({ userId, movieId: Number(id), addedAt: new Date(addedAt) }))
    .filter((row) => isMovieId(row.movieId))
    .map((row) => (Number.isNaN(row.addedAt.getTime()) ? { ...row, addedAt: new Date() } : row));
  if (rows.length) await db.insert(notInterested).values(rows).onConflictDoNothing();
  return getNotInterested(db, userId);
}
