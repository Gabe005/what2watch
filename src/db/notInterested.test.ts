import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { getNotInterested, importNotInterested, setNotInterested } from "./notInterested";
import type { Db } from "./ratings";
import * as schema from "./schema";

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

const ids = async (userId: string) =>
  Object.keys(await getNotInterested(db, userId)).map(Number).sort((a, b) => a - b);

describe("not interested", () => {
  it("hides movies and shows them again", async () => {
    await setNotInterested(db, alice, 603, true);
    await setNotInterested(db, alice, 155, true);
    expect(await ids(alice)).toEqual([155, 603]);

    await setNotInterested(db, alice, 603, false);
    expect(await ids(alice)).toEqual([155]);
  });

  it("keeps the first date when a movie is hidden twice", async () => {
    await setNotInterested(db, alice, 603, true);
    const first = (await getNotInterested(db, alice))[603];
    await new Promise((r) => setTimeout(r, 5));
    await setNotInterested(db, alice, 603, true);
    expect((await getNotInterested(db, alice))[603]).toBe(first);
  });

  it("keeps each user's hidden movies separate", async () => {
    await setNotInterested(db, alice, 603, true);
    expect(await ids(bob)).toEqual([]);
  });

  it("imports movies hidden while signed out, keeping existing dates", async () => {
    await setNotInterested(db, alice, 155, true);
    const existing = (await getNotInterested(db, alice))[155];

    const merged = await importNotInterested(db, alice, {
      155: "2020-01-01T00:00:00.000Z",
      603: "2024-05-06T07:08:09.000Z",
    });
    expect(merged).toEqual({ 155: existing, 603: "2024-05-06T07:08:09.000Z" });
  });

  it("ignores invalid imported ids and dates", async () => {
    const merged = await importNotInterested(db, alice, { 0: "2024-01-01", 603: "not a date" } as never);
    expect(Object.keys(merged)).toEqual(["603"]);
  });

  it("deletes a user's hidden movies with the user", async () => {
    await setNotInterested(db, alice, 603, true);
    await db.delete(schema.users).where(eq(schema.users.id, alice));
    expect(await ids(alice)).toEqual([]);
  });
});
