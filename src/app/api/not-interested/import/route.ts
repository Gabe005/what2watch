import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { importNotInterested } from "@/db/notInterested";
import type { NotInterested } from "@/lib/types";

/**
 * POST /api/not-interested/import with { notInterested }: copy movies hidden while signed out into
 * the account, and return everything the account has hidden.
 */
export async function POST(request: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Sign in first" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { notInterested?: unknown } | null;
  const incoming = body?.notInterested;
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    return Response.json({ error: "Expected { notInterested: { [movieId]: addedAt } }" }, { status: 400 });
  }
  const limited = Object.fromEntries(
    Object.entries(incoming)
      .filter(([, addedAt]) => typeof addedAt === "string")
      .slice(0, 2000),
  ) as NotInterested;
  return Response.json(await importNotInterested(getDb(), userId, limited));
}
