import "server-only";
import { currentUserId } from "@/auth";

/** Small helpers shared by the review and reply route handlers. */

export const error = (message: string, status: number) => Response.json({ error: message }, { status });

/** The signed-in user's id, or a 401 response to return. */
export async function requireUser(action: string): Promise<string | Response> {
  return (await currentUserId()) ?? error(`Sign in to ${action}`, 401);
}

/** A JSON request's fields, or an empty object if it isn't a JSON object. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const json: unknown = await request.json().catch(() => null);
  return json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : {};
}

/** The "body" field of a JSON request, or undefined. */
export async function readBodyField(request: Request): Promise<unknown> {
  return (await readJson(request)).body;
}

export const needsRating = () => error("Give the movie a star rating to post your review", 400);

export const tooLongOrEmpty = (what: string, max: number) =>
  error(`${what} must be between 1 and ${max.toLocaleString("en-US")} characters`, 400);
