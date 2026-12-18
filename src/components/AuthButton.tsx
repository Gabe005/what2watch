"use client";

import Image from "next/image";
import { signIn, signOut, useSession } from "next-auth/react";

export function AuthButton() {
  const { data, status } = useSession();

  if (status === "loading") return <div className="h-8 w-24" aria-hidden />;

  if (status !== "authenticated" || !data.user) {
    return (
      <button
        type="button"
        onClick={() => signIn("google")}
        aria-label="Sign in with Google"
        className="whitespace-nowrap rounded-full border border-zinc-700 px-3 py-1.5 text-sm hover:border-zinc-500"
      >
        <span className="sm:hidden">Sign in</span>
        <span className="hidden sm:inline">Sign in with Google</span>
      </button>
    );
  }

  const name = data.user.name?.split(" ")[0] ?? data.user.email ?? "You";
  return (
    <div className="flex items-center gap-3 text-sm">
      {data.user.image && (
        <Image
          src={data.user.image}
          alt=""
          width={28}
          height={28}
          unoptimized
          referrerPolicy="no-referrer"
          className="rounded-full"
        />
      )}
      <span className="hidden text-zinc-300 sm:inline">{name}</span>
      <button type="button" onClick={() => signOut()} className="text-zinc-400 hover:text-zinc-100">
        Sign out
      </button>
    </div>
  );
}

/** The footer line about where ratings and the watchlist are kept. */
export function RatingsNote() {
  const { status } = useSession();
  return (
    <p className="mt-1">
      {status === "authenticated"
        ? "Your ratings and watchlist are saved to your account."
        : "Your ratings and watchlist are saved in this browser. Sign in to keep them on every device."}
    </p>
  );
}
