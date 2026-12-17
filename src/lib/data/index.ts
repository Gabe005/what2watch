import "server-only";
import { TmdbCatalog } from "../tmdb/catalog";
import { SampleCatalog, type Catalog } from "./catalog";

let instance: Catalog | undefined;

/** Real TMDB data when TMDB_READ_TOKEN is set; otherwise the built-in sample movies. */
export function getCatalog(): Catalog {
  instance ??= process.env.TMDB_READ_TOKEN ? new TmdbCatalog() : new SampleCatalog();
  return instance;
}

export function usingSampleData(): boolean {
  return !process.env.TMDB_READ_TOKEN;
}
