import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { getRatings, setRating, type Db } from "./ratings";
import {
  cleanBody,
  createReply,
  createReview,
  deleteReply,
  deleteReview,
  hasReview,
  listReviews,
  REVIEW_MAX,
  updateReply,
  updateReview,
} from "./reviews";
import * as schema from "./schema";

let db: Db;
const alice = "user-alice";
const bob = "user-bob";
const movie = 27205;

beforeEach(async () => {
  const client = new PGlite();
  const pglite = drizzle({ client, schema });
  await migrate(pglite, { migrationsFolder: "./drizzle" });
  await pglite.insert(schema.users).values([
    { id: alice, email: "alice@example.com", name: "Alice Smith", image: "https://example.com/a.png" },
    { id: bob, email: "bob@example.com", name: null },
  ]);
  db = pglite as unknown as Db;
});

describe("cleanBody", () => {
  it("trims, normalizes line endings and squeezes blank lines", () => {
    expect(cleanBody("  Great\r\n\r\n\r\n\r\nmovie  ", 100)).toBe("Great\n\nmovie");
  });

  it("rejects empty, too long and non-text bodies", () => {
    expect(cleanBody("   \n ", 100)).toBeNull();
    expect(cleanBody("x".repeat(101), 100)).toBeNull();
    expect(cleanBody(42, 100)).toBeNull();
  });

  it("counts emoji as one character, like Postgres", () => {
    expect(cleanBody("🎬".repeat(5), 5)).toBe("🎬".repeat(5));
  });
});

describe("reviews", () => {
  it("writes and lists a review with its author's rating, without their email", async () => {
    await setRating(db, alice, movie, 4);
    const id = await createReview(db, alice, movie, "Loved the hallway fight.");
    expect(id).toBeTruthy();

    const [review] = await listReviews(db, movie);
    expect(review).toMatchObject({
      id,
      movieId: movie,
      author: { id: alice, name: "Alice Smith", image: "https://example.com/a.png" },
      stars: 4,
      body: "Loved the hallway fight.",
      replies: [],
    });
    expect(review.editedAt).toBeUndefined();
    expect(JSON.stringify(review)).not.toContain("@example.com");
  });

  it("allows one review per user per movie", async () => {
    expect(await createReview(db, alice, movie, "First")).toBeTruthy();
    expect(await createReview(db, alice, movie, "Second")).toBeNull();
    expect(await createReview(db, bob, movie, "Bob's")).toBeTruthy();
    expect(await listReviews(db, movie)).toHaveLength(2);
  });

  it("gives authors without a name a placeholder", async () => {
    await createReview(db, bob, movie, "Fine.");
    const [review] = await listReviews(db, movie);
    expect(review.author).toEqual({ id: bob, name: "Movie fan" });
    expect(review.stars).toBeUndefined();
  });

  it("lets only the author edit or delete a review", async () => {
    const id = (await createReview(db, alice, movie, "Original"))!;

    expect(await updateReview(db, bob, id, "Hacked")).toBe(false);
    expect(await deleteReview(db, bob, id)).toBe(false);

    expect(await updateReview(db, alice, id, "Edited")).toBe(true);
    const [review] = await listReviews(db, movie);
    expect(review.body).toBe("Edited");
    expect(review.editedAt).toBeDefined();

    expect(await deleteReview(db, alice, id)).toBe(true);
    expect(await listReviews(db, movie)).toEqual([]);
  });

  it("sets the author's rating when an edit comes with stars, and only for the author", async () => {
    const id = (await createReview(db, alice, movie, "Original"))!;
    expect(await updateReview(db, alice, id, "Better than I remembered", 5)).toBe(true);
    expect((await listReviews(db, movie))[0].stars).toBe(5);

    expect(await updateReview(db, bob, id, "Hacked", 1)).toBe(false);
    expect((await listReviews(db, movie))[0].stars).toBe(5);
    expect(await getRatings(db, bob)).toEqual({});
  });

  it("tells whether a user has reviewed a movie", async () => {
    expect(await hasReview(db, alice, movie)).toBe(false);
    const id = (await createReview(db, alice, movie, "Loved it"))!;
    expect(await hasReview(db, alice, movie)).toBe(true);
    expect(await hasReview(db, bob, movie)).toBe(false);
    expect(await hasReview(db, alice, 155)).toBe(false);
    await deleteReview(db, alice, id);
    expect(await hasReview(db, alice, movie)).toBe(false);
  });

  it("rejects empty or overlong bodies at the database level", async () => {
    await expect(createReview(db, alice, movie, "")).rejects.toThrow();
    await expect(createReview(db, alice, movie, "x".repeat(REVIEW_MAX + 1))).rejects.toThrow();
  });
});

describe("replies", () => {
  it("adds replies in order and lets only their author edit or delete them", async () => {
    const reviewId = (await createReview(db, alice, movie, "Great"))!;
    const first = (await createReply(db, bob, reviewId, "Agreed!"))!;
    await createReply(db, alice, reviewId, "Thanks");

    let [review] = await listReviews(db, movie);
    expect(review.replies.map((r) => r.body)).toEqual(["Agreed!", "Thanks"]);
    expect(review.replies[0].author.id).toBe(bob);

    expect(await updateReply(db, alice, first, "Not yours")).toBe(false);
    expect(await updateReply(db, bob, first, "Totally agreed!")).toBe(true);
    expect(await deleteReply(db, alice, first)).toBe(false);

    [review] = await listReviews(db, movie);
    expect(review.replies[0]).toMatchObject({ body: "Totally agreed!", editedAt: expect.any(String) });

    expect(await deleteReply(db, bob, first)).toBe(true);
    [review] = await listReviews(db, movie);
    expect(review.replies.map((r) => r.body)).toEqual(["Thanks"]);
  });

  it("can't reply to a review that doesn't exist", async () => {
    expect(await createReply(db, bob, "missing", "Hello?")).toBeNull();
  });

  it("deletes replies with their review, and everything with the user", async () => {
    const reviewId = (await createReview(db, alice, movie, "Great"))!;
    await createReply(db, bob, reviewId, "Agreed!");
    await createReview(db, bob, movie, "Mine");

    await deleteReview(db, alice, reviewId);
    expect(await db.select().from(schema.reviewReplies)).toEqual([]);

    await db.delete(schema.users).where(eq(schema.users.id, bob));
    expect(await listReviews(db, movie)).toEqual([]);
  });
});
