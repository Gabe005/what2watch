# What2Watch

Rate the movies you've watched and get recommendations that match your taste. Search the way you talk.

> **Status:** early prototype running on a 40-movie sample catalog. Real data from TMDB, Google sign-in and a Neon database are next.

## Features

- **Rate movies** from 1 to 5 stars, right from the grid or on a movie's page.
- **Recommendations** ("more like what you loved") with the reason for each pick, such as *Because you rated Inception ★★★★★ · Also directed by Christopher Nolan*.
- **Smart search, with no AI and no cost.** Simple rules turn plain sentences into filters:
  - `Action movie from 2010-2020 featuring Ryan Gosling` → **Action** · **2010–2020** · **Ryan Gosling**
  - `90s crime thrillers`, `sci-fi directed by Denis Villeneuve`, `comedies with Emma Stone`
  - Each recognised filter shows as a chip you can remove.
- **More like this** on every movie page.

## How it works

| Part | File |
|---|---|
| Search parser: genres, years, decades and people from plain text | `src/lib/search/parseQuery.ts` |
| Recommendations: content-based scoring on genres, director and lead cast, weighted by your stars | `src/lib/recommend.ts` |
| Movie data: a `Catalog` interface, with sample data today and TMDB next | `src/lib/data/catalog.ts` |

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS · Vitest

Planned: TMDB API · Neon Postgres · Auth.js (Google sign-in) · Vercel hosting

## Running locally

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests
```

## Credits

Movie data will come from [TMDB](https://www.themoviedb.org/). This product will use the TMDB API but is not endorsed or certified by TMDB.
