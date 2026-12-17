import { MyRatings } from "@/components/MyRatings";

export const metadata = { title: "My ratings · What2Watch" };

export default function RatingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My ratings</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Change or clear a rating any time. Click a star you already picked to clear it.
        </p>
      </div>
      <MyRatings />
    </div>
  );
}
