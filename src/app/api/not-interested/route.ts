import { currentUserId } from "@/auth";
import { getDb } from "@/db";
import { getNotInterested, setNotInterested } from "@/db/notInterested";
import { isMovieId } from "@/db/watchlist";

const unauthorized = () => Response.json({ error: "Sign in to save hidden movies to your account" }, { status: 401 });

/** GET /api/not-interested: movies the signed-in user hid from recommendations, as { [movieId]: addedAt }. */
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return unauthorized();
  return Response.json(await getNotInterested(getDb(), userId));
}

/** PUT /api/not-interested with { movieId, onList }: hide a movie, or show it again with onList: false. */
export async function PUT(request: Request) {
  const userId = await currentUserId();
  if (!userId) return unauthorized();

  const body = (await request.json().catch(() => null)) as { movieId?: unknown; onList?: unknown } | null;
  const movieId = body?.movieId;
  const onList = body?.onList;
  if (!isMovieId(movieId) || typeof onList !== "boolean") {
    return Response.json({ error: "Expected { movieId: number, onList: boolean }" }, { status: 400 });
  }

  await setNotInterested(getDb(), userId, movieId, onList);
  return new Response(null, { status: 204 });
}
