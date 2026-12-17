import Link from "next/link";
import { Suspense } from "react";
import { getCatalog } from "@/lib/data";
import { GENRES, genreById } from "@/lib/genres";
import { isEmpty, paramsFromQuery, queryFromParams } from "@/lib/searchParams";
import type { ParsedQuery } from "@/lib/types";
import { MovieCard, MovieGrid } from "@/components/MovieCard";
import { SearchBox } from "@/components/SearchBox";

export const metadata = { title: "Search · What2Watch" };

// The search box and results depend on the URL, so they stream in behind a fallback
// while the page shell shows instantly.
export default function SearchPage(props: PageProps<"/search">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Searching…</p>}>
      <SearchContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const { query, typed } = queryFromParams(await searchParams);
  const empty = isEmpty(query);
  const result = empty ? null : await getCatalog().search(query);
  const hasYears = query.yearFrom !== undefined || query.yearTo !== undefined;

  // Chips show what the search understood; each one links to the same search without it.
  const without = (change: Partial<ParsedQuery>) => `/search?${paramsFromQuery({ ...query, ...change })}`;
  const chips = [
    ...query.genreIds.map((id) => ({
      label: genreById(id)?.name ?? `Genre ${id}`,
      href: without({ genreIds: query.genreIds.filter((g) => g !== id) }),
    })),
    ...(hasYears
      ? [{ label: yearLabel(query), href: without({ yearFrom: undefined, yearTo: undefined }) }]
      : []),
    ...query.people.map((name) => ({
      label: result?.people.find((p) => p.name.toLowerCase() === name.toLowerCase())?.name ?? name,
      href: without({ people: query.people.filter((p) => p !== name) }),
    })),
    ...(result && !query.people.length && result.people.length
      ? result.people.map((p) => ({ label: p.name, href: without({ text: "" }) }))
      : []),
    ...(query.text && !(result && !query.people.length && result.people.length)
      ? [{ label: `“${query.text}”`, href: without({ text: "" }) }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-8">
      <SearchBox initial={typed} />

      <details className="group rounded-xl border border-zinc-800 p-4" open={empty}>
        <summary className="cursor-pointer text-sm text-zinc-300">Filters</summary>
        <form action="/search" className="mt-4 grid gap-4 sm:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Genre
            <select
              name="g"
              defaultValue={query.genreIds[0] ?? ""}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100"
            >
              <option value="">Any</option>
              {GENRES.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            From year
            <input name="from" type="number" min={1900} max={2100} defaultValue={query.yearFrom}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            To year
            <input name="to" type="number" min={1900} max={2100} defaultValue={query.yearTo}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Actor or director
            <input name="with" defaultValue={query.people.join(", ")} placeholder="e.g. Emma Stone"
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100" />
          </label>
          <input type="hidden" name="text" value={query.text} />
          <div className="sm:col-span-4">
            <button className="rounded-full bg-zinc-100 px-4 py-1.5 text-sm font-medium text-zinc-950 hover:bg-white">
              Apply filters
            </button>
          </div>
        </form>
      </details>

      {result && (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-zinc-400">
              {result.movies.length} result{result.movies.length === 1 ? "" : "s"} for
            </span>
            {chips.map((chip) => (
              <Link
                key={chip.label}
                href={chip.href}
                className="flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-amber-200 hover:border-amber-300"
                title="Remove this filter"
              >
                {chip.label} <span aria-hidden className="text-amber-200/60">×</span>
                <span className="sr-only">(remove)</span>
              </Link>
            ))}
          </div>
          {result.relaxedText && (
            <p className="text-sm text-zinc-400">
              Nothing matched “{query.text}”, so these results ignore it.
            </p>
          )}
          {result.movies.length ? (
            <MovieGrid>
              {result.movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} rateable />
              ))}
            </MovieGrid>
          ) : (
            <p className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-zinc-300">
              No movies match all of that. Try removing a filter.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function yearLabel(q: ParsedQuery): string {
  if (q.yearFrom !== undefined && q.yearTo !== undefined) {
    return q.yearFrom === q.yearTo ? `${q.yearFrom}` : `${q.yearFrom}–${q.yearTo}`;
  }
  if (q.yearFrom !== undefined) return `${q.yearFrom} or later`;
  return `${q.yearTo} or earlier`;
}
