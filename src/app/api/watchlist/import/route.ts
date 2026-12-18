import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { importWatchlist } from "@/db/watchlist";
import type { Watchlist } from "@/lib/types";

/**
 * POST /api/watchlist/import with { watchlist }: copy a watchlist kept while signed out into the
 * account, and return the account's watchlist.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Sign in first" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { watchlist?: unknown } | null;
  const incoming = body?.watchlist;
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    return Response.json({ error: "Expected { watchlist: { [movieId]: addedAt } }" }, { status: 400 });
  }
  const limited = Object.fromEntries(
    Object.entries(incoming)
      .filter(([, addedAt]) => typeof addedAt === "string")
      .slice(0, 2000),
  ) as Watchlist;
  return Response.json(await importWatchlist(getDb(), userId, limited));
}
