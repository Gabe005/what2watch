import { defineConfig } from "drizzle-kit";

// Reads DATABASE_URL from .env.local, loaded by the npm scripts.
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
