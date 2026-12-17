import { getCatalog } from "@/lib/data";

/** GET /api/movies?ids=1,2,3 */
export async function GET(request: Request) {
  const ids = (new URL(request.url).searchParams.get("ids") ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 500);
  return Response.json(await getCatalog().getMovies(ids));
}
