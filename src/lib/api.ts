import "server-only";
import { currentUserId } from "@/auth";

/** Small helpers shared by the review and reply route handlers. */

export const error = (message: string, status: number) => Response.json({ error: message }, { status });

/** The signed-in user's id, or a 401 response to return. */
export async function requireUser(action: string): Promise<string | Response> {
  return (await currentUserId()) ?? error(`Sign in to ${action}`, 401);
}

/** The "body" field of a JSON request, or undefined. */
export async function readBodyField(request: Request): Promise<unknown> {
  const json = (await request.json().catch(() => null)) as { body?: unknown } | null;
  return json?.body;
}

export const tooLongOrEmpty = (what: string, max: number) =>
  error(`${what} must be between 1 and ${max.toLocaleString("en-US")} characters`, 400);
