import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { getDb } from "@/db";
import { accounts, users } from "@/db/schema";

/** Sign-in needs Google credentials, a secret for signing cookies, and the database. */
export function authConfigured(): boolean {
  return Boolean(
    process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET && process.env.DATABASE_URL,
  );
}

// The config is built per request (lazy form), so a missing DATABASE_URL doesn't crash the app at startup.
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  // Users and Google accounts are stored in Neon; sessions are signed cookies (JWT), so no session table.
  adapter: authConfigured() ? DrizzleAdapter(getDb(), { usersTable: users, accountsTable: accounts }) : undefined,
  providers: [Google], // reads AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET
  session: { strategy: "jwt" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
}));

/** The signed-in user's id, or undefined. */
export async function currentUserId(): Promise<string | undefined> {
  if (!authConfigured()) return undefined;
  const session = await auth();
  return session?.user?.id ?? undefined;
}
