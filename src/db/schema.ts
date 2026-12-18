import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

/**
 * Users and accounts follow the shape the Auth.js Drizzle adapter expects.
 * Sessions live in signed cookies (JWT strategy), so there is no session table.
 */
export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [primaryKey({ columns: [account.provider, account.providerAccountId] })],
);

/** One row per movie a user rated. Movie ids are TMDB ids. */
export const ratings = pgTable(
  "rating",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: integer("movieId").notNull(),
    stars: smallint("stars").notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (rating) => [
    primaryKey({ columns: [rating.userId, rating.movieId] }),
    check("rating_stars_1_to_5", sql`${rating.stars} between 1 and 5`),
  ],
);

/** Movies a user wants to watch later. Movie ids are TMDB ids. */
export const watchlist = pgTable(
  "watchlist",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: integer("movieId").notNull(),
    addedAt: timestamp("addedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (item) => [primaryKey({ columns: [item.userId, item.movieId] })],
);

/** Movies a user doesn't want recommended. Movie ids are TMDB ids. */
export const notInterested = pgTable(
  "not_interested",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: integer("movieId").notNull(),
    addedAt: timestamp("addedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (item) => [primaryKey({ columns: [item.userId, item.movieId] })],
);

/** Review and reply length limits, shared by the database checks, the API and the forms. */
export const REVIEW_MAX = 5000;
export const REPLY_MAX = 2000;

/** A written, text-only review of a movie. One per user per movie: writing again means editing it. */
export const reviews = pgTable(
  "review",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    movieId: integer("movieId").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    /** Set only when the author edits it. */
    editedAt: timestamp("editedAt", { mode: "date" }),
  },
  (review) => [
    unique("review_user_movie").on(review.userId, review.movieId),
    index("review_movie_idx").on(review.movieId, review.createdAt),
    check("review_body_length", sql`char_length(${review.body}) between 1 and ${sql.raw(String(REVIEW_MAX))}`),
  ],
);

/** A reply to a review. Deleting the review deletes its replies. */
export const reviewReplies = pgTable(
  "review_reply",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    reviewId: text("reviewId")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    editedAt: timestamp("editedAt", { mode: "date" }),
  },
  (reply) => [
    index("review_reply_review_idx").on(reply.reviewId, reply.createdAt),
    check("review_reply_body_length", sql`char_length(${reply.body}) between 1 and ${sql.raw(String(REPLY_MAX))}`),
  ],
);
