import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let instance: ReturnType<typeof create> | undefined;

function create(url: string) {
  return drizzle({ client: neon(url), schema });
}

/** The Neon database, connected on first use. Throws if DATABASE_URL is not set. */
export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  instance ??= create(url);
  return instance;
}
