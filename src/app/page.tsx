import { catalog } from "@/lib/data/catalog";
import { MovieCard, MovieGrid } from "@/components/MovieCard";
import { Recommendations } from "@/components/Recommendations";
import { SearchBox } from "@/components/SearchBox";

export default async function Home() {
  const popular = await catalog.popular(18);

  return (
    <div className="flex flex-col gap-14">
      <section className="mx-auto flex max-w-2xl flex-col items-center gap-5 pt-6 text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
          Find your next movie.
        </h1>
        <p className="text-zinc-400">
          Rate what you’ve watched, then search the way you talk.
        </p>
        <SearchBox large />
      </section>

      <Recommendations />

      <section>
        <h2 className="mb-1 text-xl font-semibold">Rate what you’ve seen</h2>
        <p className="mb-5 text-sm text-zinc-400">Click the stars. Skip anything you haven’t watched.</p>
        <MovieGrid>
          {popular.map((movie) => (
            <MovieCard key={movie.id} movie={movie} rateable />
          ))}
        </MovieGrid>
      </section>
    </div>
  );
}
