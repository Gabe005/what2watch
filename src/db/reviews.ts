import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { Author, Review, ReviewReply } from "../lib/types";
import type { Stars } from "../lib/types";
import { isStars, setRating, type Db } from "./ratings";
import { REPLY_MAX, REVIEW_MAX, ratings, reviewReplies, reviews, users } from "./schema";

export { REPLY_MAX, REVIEW_MAX };

/**
 * Tidy text from a form: normalize line endings, trim, and allow at most one blank line in a row.
 * Returns null when it is empty or longer than max (counted in characters, as Postgres counts them).
 */
export function cleanBody(raw: unknown, max: number): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const length = [...text].length;
  return length >= 1 && length <= max ? text : null;
}

const MAX_REVIEWS_SHOWN = 200;

function author(row: { userId: string; name: string | null; image: string | null }): Author {
  return { id: row.userId, name: row.name?.trim() || "Movie fan", ...(row.image ? { image: row.image } : {}) };
}

const iso = (date: Date | null) => (date ? { editedAt: date.toISOString() } : {});

/** A movie's reviews, newest first, each with its replies oldest first. */
export async function listReviews(db: Db, movieId: number): Promise<Review[]> {
  const rows = await db
    .select({
      id: reviews.id,
      userId: reviews.userId,
      body: reviews.body,
      createdAt: reviews.createdAt,
      editedAt: reviews.editedAt,
      name: users.name,
      image: users.image,
      stars: ratings.stars,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .leftJoin(ratings, and(eq(ratings.userId, reviews.userId), eq(ratings.movieId, reviews.movieId)))
    .where(eq(reviews.movieId, movieId))
    .orderBy(desc(reviews.createdAt))
    .limit(MAX_REVIEWS_SHOWN);
  if (!rows.length) return [];

  const replyRows = await db
    .select({
      id: reviewReplies.id,
      reviewId: reviewReplies.reviewId,
      userId: reviewReplies.userId,
      body: reviewReplies.body,
      createdAt: reviewReplies.createdAt,
      editedAt: reviewReplies.editedAt,
      name: users.name,
      image: users.image,
    })
    .from(reviewReplies)
    .innerJoin(users, eq(users.id, reviewReplies.userId))
    .where(inArray(reviewReplies.reviewId, rows.map((r) => r.id)))
    .orderBy(asc(reviewReplies.createdAt));

  const repliesByReview = new Map<string, ReviewReply[]>();
  for (const r of replyRows) {
    const list = repliesByReview.get(r.reviewId) ?? [];
    list.push({
      id: r.id,
      reviewId: r.reviewId,
      author: author(r),
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      ...iso(r.editedAt),
    });
    repliesByReview.set(r.reviewId, list);
  }

  return rows.map((r) => ({
    id: r.id,
    movieId,
    author: author(r),
    ...(isStars(r.stars) ? { stars: r.stars } : {}),
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    ...iso(r.editedAt),
    replies: repliesByReview.get(r.id) ?? [],
  }));
}

/** Whether this user has written a review of the movie. */
export async function hasReview(db: Db, userId: string, movieId: number): Promise<boolean> {
  const rows = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.movieId, movieId)))
    .limit(1);
  return rows.length > 0;
}

/** Write a review. Returns its id, or null if this user already reviewed the movie. */
export async function createReview(db: Db, userId: string, movieId: number, body: string): Promise<string | null> {
  const [row] = await db
    .insert(reviews)
    .values({ userId, movieId, body })
    .onConflictDoNothing({ target: [reviews.userId, reviews.movieId] })
    .returning({ id: reviews.id });
  return row?.id ?? null;
}

/**
 * Edit a review, and set the author's rating of the movie when stars are given.
 * Only its author can; returns false if it isn't theirs or doesn't exist.
 */
export async function updateReview(
  db: Db,
  userId: string,
  reviewId: string,
  body: string,
  stars?: Stars,
): Promise<boolean> {
  const [row] = await db
    .update(reviews)
    .set({ body, editedAt: new Date() })
    .where(and(eq(reviews.id, reviewId), eq(reviews.userId, userId)))
    .returning({ movieId: reviews.movieId });
  if (!row) return false;
  if (stars) await setRating(db, userId, row.movieId, stars);
  return true;
}

/** Delete a review and its replies. Only its author can. */
export async function deleteReview(db: Db, userId: string, reviewId: string): Promise<boolean> {
  const rows = await db
    .delete(reviews)
    .where(and(eq(reviews.id, reviewId), eq(reviews.userId, userId)))
    .returning({ id: reviews.id });
  return rows.length > 0;
}

/** Reply to a review. Returns the reply's id, or null if the review doesn't exist. */
export async function createReply(db: Db, userId: string, reviewId: string, body: string): Promise<string | null> {
  const [review] = await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.id, reviewId));
  if (!review) return null;
  try {
    const [row] = await db.insert(reviewReplies).values({ reviewId, userId, body }).returning({ id: reviewReplies.id });
    return row.id;
  } catch (error) {
    // The review was deleted between the check and the insert.
    if (String((error as { cause?: unknown })?.cause ?? error).includes("foreign key")) return null;
    throw error;
  }
}

/** Edit a reply. Only its author can. */
export async function updateReply(db: Db, userId: string, replyId: string, body: string): Promise<boolean> {
  const rows = await db
    .update(reviewReplies)
    .set({ body, editedAt: new Date() })
    .where(and(eq(reviewReplies.id, replyId), eq(reviewReplies.userId, userId)))
    .returning({ id: reviewReplies.id });
  return rows.length > 0;
}

/** Delete a reply. Only its author can. */
export async function deleteReply(db: Db, userId: string, replyId: string): Promise<boolean> {
  const rows = await db
    .delete(reviewReplies)
    .where(and(eq(reviewReplies.id, replyId), eq(reviewReplies.userId, userId)))
    .returning({ id: reviewReplies.id });
  return rows.length > 0;
}
