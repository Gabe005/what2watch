import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { importRatings } from "@/db/ratings";
import type { Ratings } from "@/lib/types";

/**
 * POST /api/ratings/import with { ratings }: copy ratings made while signed out into the account
 * (ratings already in the account win), and return the account's ratings.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Sign in first" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { ratings?: unknown } | null;
  const incoming = body?.ratings;
  if (!incoming || typeof incoming !== "object") {
    return Response.json({ error: "Expected { ratings: { [movieId]: 1-5 } }" }, { status: 400 });
  }
  const limited = Object.fromEntries(Object.entries(incoming).slice(0, 2000)) as Ratings;
  return Response.json(await importRatings(getDb(), userId, limited));
}
