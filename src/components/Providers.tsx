"use client";

import { SessionProvider, useSession } from "next-auth/react";
import { useEffect } from "react";
import { connectAccount, disconnectAccount } from "@/lib/ratingsStore";

/** Session context, plus switching ratings between this browser and the account. */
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
    if (status === "authenticated" && userId) void connectAccount(userId);
    else if (status === "unauthenticated") disconnectAccount();
  }, [status, userId]);

  return null;
}
