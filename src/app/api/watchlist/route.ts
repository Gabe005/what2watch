import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { getWatchlist, isMovieId, setOnWatchlist } from "@/db/watchlist";

const unauthorized = () => Response.json({ error: "Sign in to save your watchlist to your account" }, { status: 401 });

/** GET /api/watchlist: the signed-in user's watchlist, as { [movieId]: addedAt }. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return unauthorized();
  return Response.json(await getWatchlist(getDb(), userId));
}

/** PUT /api/watchlist with { movieId, onList }: add a movie, or take it off with onList: false. */
export async function PUT(request: Request) {
  const userId = await currentUserId();
  if (!userId) return unauthorized();

  const body = (await request.json().catch(() => null)) as { movieId?: unknown; onList?: unknown } | null;
  const movieId = body?.movieId;
  const onList = body?.onList;
  if (!isMovieId(movieId) || typeof onList !== "boolean") {
    return Response.json({ error: "Expected { movieId: number, onList: boolean }" }, { status: 400 });
  }

  await setOnWatchlist(getDb(), userId, movieId, onList);
  return new Response(null, { status: 204 });
}
