"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useEffect } from "react";
import { connectAccount, disconnectAccount } from "@/lib/ratingsStore";
import { connectWatchlist, disconnectWatchlist } from "@/lib/watchlistStore";

/** Session context, plus switching ratings and the watchlist between this browser and the account. */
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
    } else if (status === "unauthenticated") {
      disconnectAccount();
      disconnectWatchlist();
    }
  }, [status, userId]);

  return null;
}
