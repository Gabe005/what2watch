"use client";

import { createMovieListStore } from "./movieListStore";
import type { NotInterested } from "./types";

/**
 * Movies the user marked "Not interested", which recommendations skip: in this browser when
 * signed out, in their account when signed in (see movieListStore).
 */
const store = createMovieListStore({
  key: "w2w:not-interested:v1",
  endpoint: "/api/not-interested",
  importEndpoint: "/api/not-interested/import",
  importField: "notInterested",
});

/** Hide a movie from recommendations, or show it again. */
export const setNotInterested = store.set;

export const connectNotInterested = store.connect;
export const disconnectNotInterested = store.disconnect;

export const useNotInterested: () => NotInterested = store.useList;
