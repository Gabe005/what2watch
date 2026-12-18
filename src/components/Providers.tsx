"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useEffect } from "react";
import { connectNotInterested, disconnectNotInterested } from "@/lib/notInterestedStore";
import { connectAccount, disconnectAccount } from "@/lib/ratingsStore";
import { connectWatchlist, disconnectWatchlist } from "@/lib/watchlistStore";

/** Session context, plus switching ratings and the movie lists between this browser and the account. */
export function Providers({ authEnabled, children }: { authEnabled: boolean; children: React.ReactNode }) {
  if (!authEnabled) return <>{children}</>;
  return (
    <SessionProvider>
      <RatingsSync />
      {children}
    </SessionProvider>
  );
}

function RatingsSync() {
  const { data, status } = useSession();
  const userId = data?.user?.id;

  useEffect(() => {
    if (status === "authenticated" && userId) {
      // Ratings first, so the watchlist import can skip movies that turn out to be rated.
      void connectAccount(userId)
        .catch(() => {})
        .then(() => connectWatchlist(userId))
        .catch(() => {}); // offline: keep using this browser's lists
      void connectNotInterested(userId).catch(() => {});
    } else if (status === "unauthenticated") {
      disconnectAccount();
      disconnectWatchlist();
      disconnectNotInterested();
    }
  }, [status, userId]);

  return null;
}
