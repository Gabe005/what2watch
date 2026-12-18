import { MyRatings } from "@/components/MyRatings";

export const metadata = { title: "My ratings · What2Watch" };

export default function RatingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My ratings</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Change a rating any time, or remove it if you rated the wrong movie.
        </p>
      </div>
      <MyRatings />
    </div>
  );
}
