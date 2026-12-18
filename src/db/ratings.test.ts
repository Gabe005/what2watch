import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { getRatings, importRatings, setRating, type Db } from "./ratings";
import * as schema from "./schema";

// A real Postgres (PGlite, in memory) with the same migrations the app runs on Neon.
let db: Db;
const alice = "user-alice";
const bob = "user-bob";

beforeEach(async () => {
  const client = new PGlite();
  const pglite = drizzle({ client, schema });
  await migrate(pglite, { migrationsFolder: "./drizzle" });
  await pglite.insert(schema.users).values([
    { id: alice, email: "alice@example.com" },
    { id: bob, email: "bob@example.com" },
  ]);
  db = pglite as unknown as Db;
});

describe("ratings", () => {
  it("sets, changes and clears a rating", async () => {
    await setRating(db, alice, 27205, 5);
    expect(await getRatings(db, alice)).toEqual({ 27205: 5 });

    await setRating(db, alice, 27205, 3);
    expect(await getRatings(db, alice)).toEqual({ 27205: 3 });

    await setRating(db, alice, 27205, null);
    expect(await getRatings(db, alice)).toEqual({});
  });

  it("keeps each user's ratings separate", async () => {
    await setRating(db, alice, 155, 5);
    await setRating(db, bob, 155, 1);
    expect(await getRatings(db, alice)).toEqual({ 155: 5 });
    expect(await getRatings(db, bob)).toEqual({ 155: 1 });
  });

  it("imports signed-out ratings without overwriting the account's", async () => {
    await setRating(db, alice, 155, 2);
    const merged = await importRatings(db, alice, { 155: 5, 603: 4 });
    expect(merged).toEqual({ 155: 2, 603: 4 });
  });

  it("ignores invalid imported values", async () => {
    const merged = await importRatings(db, alice, { 603: 9, 0: 5, 680: 4 } as never);
    expect(merged).toEqual({ 680: 4 });
  });

  it("rejects stars outside 1-5 at the database level", async () => {
    await expect(setRating(db, alice, 1, 7 as never)).rejects.toThrow();
  });

  it("deletes a user's ratings with the user", async () => {
    await setRating(db, alice, 155, 5);
    await db.delete(schema.users).where(eq(schema.users.id, alice));
    expect(await getRatings(db, alice)).toEqual({});
  });
});
