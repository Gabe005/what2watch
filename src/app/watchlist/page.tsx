import { MyWatchlist } from "@/components/MyWatchlist";

export const metadata = { title: "Watchlist · What2Watch" };

export default function WatchlistPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Watchlist</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Movies you want to see. Rate one once you’ve watched it and it moves to your ratings.
        </p>
      </div>
      <MyWatchlist />
    </div>
  );
}
