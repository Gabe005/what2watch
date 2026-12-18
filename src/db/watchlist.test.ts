import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { setRating, type Db } from "./ratings";
import * as schema from "./schema";
import { getWatchlist, importWatchlist, setOnWatchlist } from "./watchlist";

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

const ids = async (userId: string) => Object.keys(await getWatchlist(db, userId)).map(Number).sort((a, b) => a - b);

describe("watchlist", () => {
  it("adds and removes movies", async () => {
    await setOnWatchlist(db, alice, 603, true);
    await setOnWatchlist(db, alice, 155, true);
    expect(await ids(alice)).toEqual([155, 603]);

    await setOnWatchlist(db, alice, 603, false);
    expect(await ids(alice)).toEqual([155]);
  });

  it("keeps the first added date when a movie is added twice", async () => {
    await setOnWatchlist(db, alice, 603, true);
    const first = (await getWatchlist(db, alice))[603];
    await new Promise((r) => setTimeout(r, 5));
    await setOnWatchlist(db, alice, 603, true);
    expect((await getWatchlist(db, alice))[603]).toBe(first);
  });

  it("keeps each user's watchlist separate", async () => {
    await setOnWatchlist(db, alice, 603, true);
    expect(await ids(bob)).toEqual([]);
  });

  it("takes a movie off the watchlist when it is rated", async () => {
    await setOnWatchlist(db, alice, 603, true);
    await setOnWatchlist(db, alice, 155, true);
    await setRating(db, alice, 603, 4);
    expect(await ids(alice)).toEqual([155]);
  });

  it("imports a signed-out watchlist, skipping rated movies and keeping existing dates", async () => {
    await setOnWatchlist(db, alice, 155, true);
    const existing = (await getWatchlist(db, alice))[155];
    await setRating(db, alice, 680, 5);

    const merged = await importWatchlist(db, alice, {
      155: "2020-01-01T00:00:00.000Z",
      603: "2024-05-06T07:08:09.000Z",
      680: "2024-01-01T00:00:00.000Z",
    });
    expect(merged).toEqual({ 155: existing, 603: "2024-05-06T07:08:09.000Z" });
  });

  it("ignores invalid imported ids and dates", async () => {
    const merged = await importWatchlist(db, alice, { 0: "2024-01-01", 603: "not a date" } as never);
    expect(Object.keys(merged)).toEqual(["603"]);
  });

  it("deletes a user's watchlist with the user", async () => {
    await setOnWatchlist(db, alice, 603, true);
    await db.delete(schema.users).where(eq(schema.users.id, alice));
    expect(await ids(alice)).toEqual([]);
  });
});
