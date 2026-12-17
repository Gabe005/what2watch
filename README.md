# What2Watch

Rate the movies you've watched and get recommendations that match your taste. Search the way you talk.

> **Status:** prototype with live movie data from TMDB. Google sign-in and a Neon database are next; until then, ratings are saved in your browser.

## Features

- **Rate movies** from 1 to 5 stars, right from the grid or on a movie's page.
- **Recommendations** ("more like what you loved") with the reason for each pick, such as *Because you rated Inception ★★★★★ · Also directed by Christopher Nolan*.
- **Smart search, with no AI and no cost.** Simple rules turn plain sentences into filters:
  - `Action movie from 2010-2020 featuring Ryan Gosling` → **Action** · **2010–2020** · **Ryan Gosling**
  - `90s crime thrillers`, `sci-fi directed by Denis Villeneuve`, `comedies with Emma Stone`
  - Each recognised filter shows as a chip you can remove.
- **More like this** on every movie page.
- **Real movie data from TMDB:** posters, cast, crew and scores, with links to TMDB and IMDb.

## How it works

| Part | File |
|---|---|
| Search parser: genres, years, decades and people from plain text | `src/lib/search/parseQuery.ts` |
| Recommendations: content-based scoring on genres, director and lead cast, weighted by your stars | `src/lib/recommend.ts` |
| Movie data: one `Catalog` interface with two implementations, TMDB or built-in samples | `src/lib/data/` |
| TMDB catalog: searches people through their filmographies (directors by their director credits only); recommendation candidates come from TMDB's "also liked" lists and loved directors' best-known films | `src/lib/tmdb/` |

## Tech stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS · TMDB API · Vitest

TMDB responses are cached on the server for a day, and the API token never reaches the browser.

Planned: Neon Postgres · Auth.js (Google sign-in) · Vercel hosting

## Running locally

```bash
npm install
cp .env.example .env.local   # then paste your TMDB "API Read Access Token"
npm run dev                  # http://localhost:3000
npm test                     # unit tests
```

Without a TMDB token, the app runs on 40 built-in sample movies.

## Credits

Movie data and images come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
