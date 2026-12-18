"use client";

import { createMovieListStore } from "./movieListStore";
import type { Watchlist } from "./types";

/**
 * The movies the user wants to watch: in this browser when signed out, in their account when
 * signed in (see movieListStore). On sign-in, a watchlist kept while signed out is copied over.
 */
const store = createMovieListStore({
  key: "w2w:watchlist:v1",
  endpoint: "/api/watchlist",
  importEndpoint: "/api/watchlist/import",
  importField: "watchlist",
});

/** Add a movie to the watchlist, or take it off. */
export const setOnWatchlist = store.set;

/**
 * A movie was rated, so it's been watched: take it off the list on this screen.
 * The server already does the same when it saves the rating.
 */
export const markWatched = store.removeLocally;

/** Switch to the signed-in user's account, copying in a watchlist kept while signed out. */
export const connectWatchlist = store.connect;

/** Back to this browser's watchlist after signing out. */
export const disconnectWatchlist = store.disconnect;

export const useWatchlist: () => Watchlist = store.useList;
