# What2Watch

Rate the movies you've watched and get recommendations that match your taste. Search the way you talk.

> **Status:** working prototype: live movie data from TMDB, Google sign-in, and ratings saved to your account in Postgres (Neon). Deployment to Vercel is next.

## Features

- **Rate movies** from 1 to 5 stars, right from the grid or on a movie's page.
- **Watchlist:** bookmark any movie to watch later, from its poster or its page. Rating a movie takes it off the watchlist, since you've now seen it.
- **Write reviews** of the movies you've seen, and reply to other people's reviews.
- **Sign in with Google** to keep your ratings and watchlist on every device. Anything saved before signing in is moved into your account, and never overwrites what's already there.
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
| Accounts, ratings, watchlist and reviews: Drizzle schema and SQL migrations; database functions tested against a real in-memory Postgres (PGlite) | `src/db/`, `drizzle/` |
| Sign-in: Auth.js with Google, users stored through the Drizzle adapter, sessions in signed cookies | `src/auth.ts` |
| TMDB catalog: searches people through their filmographies (directors by their director credits only); recommendation candidates come from TMDB's "also liked" lists and loved directors' best-known films | `src/lib/tmdb/` |
| Reviews and replies: one review per person per movie, which always comes with a star rating (the author's rating of the movie); posting a review without stars, or removing the rating behind a review, is refused | `src/db/reviews.ts`, `src/components/Reviews.tsx` |

## Tech stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS · Auth.js (Google) · Neon Postgres · Drizzle ORM · TMDB API · Vitest

TMDB responses are cached on the server for a day. API keys and secrets stay on the server and never reach the browser.

Planned: Vercel hosting

## Running locally

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run db:migrate           # create the tables in your database
npm run dev                  # http://localhost:3000
npm test                     # unit tests
```

| Variable | Where to get it | Without it |
|---|---|---|
| `TMDB_READ_TOKEN` | [TMDB settings → API](https://www.themoviedb.org/settings/api): "API Read Access Token" | Runs on 40 built-in sample movies |
| `DATABASE_URL` | [Neon](https://console.neon.tech) project → Connect | No sign-in; ratings stay in the browser |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google Cloud → Google Auth Platform → Clients → Web application, with redirect URI `http://localhost:3000/api/auth/callback/google` | No sign-in |
| `AUTH_SECRET` | `npx auth secret`, or any random 32+ character string | No sign-in |

## Credits

Movie data and images come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.
