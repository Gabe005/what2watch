"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const EXAMPLES = [
  "Action movie from 2010-2020 featuring Ryan Gosling",
  "90s crime thrillers",
  "sci-fi directed by Denis Villeneuve",
  "comedies with Emma Stone",
];

export function SearchBox({ initial = "", large = false }: { initial?: string; large?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  const go = (q: string) => {
    const trimmed = q.trim();
    if (trimmed) router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
        }}
        className={`flex w-full items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/80 pl-5 pr-1.5 focus-within:border-amber-400 ${
          large ? "py-1.5" : "py-1"
        }`}
      >
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Try “90s comedies with Jim Carrey”"
          aria-label="Search movies"
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-zinc-500 ${large ? "text-lg" : "text-sm"}`}
        />
        <button
          type="submit"
          className={`rounded-full bg-amber-400 font-medium text-zinc-950 hover:bg-amber-300 ${
            large ? "px-5 py-2" : "px-4 py-1.5 text-sm"
          }`}
        >
          Search
        </button>
      </form>
      {large && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setValue(example);
                go(example);
              }}
              className="rounded-full border border-zinc-800 px-3 py-1 text-xs text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            >
              {example}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
