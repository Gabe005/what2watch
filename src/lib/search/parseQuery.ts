import { GENRE_ALIASES } from "../genres";
import type { ParsedQuery } from "../types";

/**
 * Free, rule-based "natural language" search.
 *
 * It recognises three things and leaves the rest as plain text:
 *   - genres:  "action", "sci-fi", "scary"
 *   - years:   "2010-2020", "between 2010 and 2020", "90s", "after 2015", "before 2000", "in 2014"
 *   - people:  names after "starring", "featuring", "with", "by", "directed by"
 *
 * Example: "Action movie from 2010-2020 featuring Ryan Gosling"
 *   -> { genreIds: [28], yearFrom: 2010, yearTo: 2020, people: ["Ryan Gosling"], text: "" }
 */

const YEAR = "((?:19|20)\\d{2})";

const RANGE = new RegExp(
  `\\b(?:from\\s+|between\\s+)?${YEAR}\\s*(?:-|–|—|to|and|through|until)\\s*${YEAR}\\b`,
  "gi",
);
const DECADE = /\b(?:from\s+|in\s+)?(?:the\s+)?'?((?:19|20)?\d0)'?s\b/gi;
const AFTER = new RegExp(`\\b(after|since|newer than|post)\\s+${YEAR}\\b`, "gi");
const BEFORE = new RegExp(`\\b(before|older than|until|pre)\\s+${YEAR}\\b`, "gi");
const SINGLE = new RegExp(`\\b(?:from\\s+|in\\s+)?${YEAR}\\b`, "gi");

/** Words that introduce a person's name. */
const PERSON_INTRO = new Set(["starring", "featuring", "feat", "ft", "with", "by", "director", "directed"]);

/** Words that end a name being collected. */
const NAME_STOP = new Set([
  "from", "in", "between", "after", "before", "since", "until", "during",
  "movie", "movies", "film", "films", "that", "which", "released", "made", "set",
]);

/** Words dropped from the leftover text, but only when something else was recognised. */
const FILLER = new Set([
  "a", "an", "the", "some", "any", "good", "great", "best", "top", "show", "me", "find", "i", "want",
  "movie", "movies", "film", "films", "flick", "flicks", "from", "in", "of", "and", "released", "made",
  "between", "during", "set", "that", "which", "is", "are", "to", "watch",
]);

const MULTI_WORD_ALIASES = Object.keys(GENRE_ALIASES)
  .filter((alias) => /[\s-]/.test(alias))
  .sort((a, b) => b.length - a.length);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decadeStart(digits: string): number {
  if (digits.length === 4) return Number(digits);
  const two = Number(digits);
  return two >= 30 ? 1900 + two : 2000 + two;
}

function clean(word: string): string {
  return word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

export function parseQuery(raw: string): ParsedQuery {
  const result: ParsedQuery = { genreIds: [], people: [], text: "" };
  const input = raw.trim();
  if (!input) return result;

  let rest = ` ${input} `;
  let from: number | undefined;
  let to: number | undefined;
  const narrow = (f?: number, t?: number) => {
    if (f !== undefined) from = from === undefined ? f : Math.max(from, f);
    if (t !== undefined) to = to === undefined ? t : Math.min(to, t);
  };

  // --- Years -------------------------------------------------------------
  rest = rest.replace(RANGE, (_m, a: string, b: string) => {
    const [lo, hi] = [Number(a), Number(b)].sort((x, y) => x - y);
    narrow(lo, hi);
    return " ";
  });
  rest = rest.replace(DECADE, (_m, d: string) => {
    const start = decadeStart(d);
    narrow(start, start + 9);
    return " ";
  });
  rest = rest.replace(AFTER, (_m, word: string, y: string) => {
    narrow(word.toLowerCase() === "since" ? Number(y) : Number(y) + 1, undefined);
    return " ";
  });
  rest = rest.replace(BEFORE, (_m, word: string, y: string) => {
    narrow(undefined, word.toLowerCase() === "until" ? Number(y) : Number(y) - 1);
    return " ";
  });
  // A lone year ("2012") is more likely a title than a filter, so only use it when there is more to the query.
  if (!/^(?:19|20)\d{2}$/.test(input)) {
    rest = rest.replace(SINGLE, (_m, y: string) => {
      narrow(Number(y), Number(y));
      return " ";
    });
  }
  result.yearFrom = from;
  result.yearTo = to;

  // --- Multi-word genres ("science fiction", "sci-fi") ----------------------
  const genreIds = new Set<number>();
  for (const alias of MULTI_WORD_ALIASES) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(alias)}(?![\\p{L}\\p{N}])`, "giu");
    rest = rest.replace(re, () => {
      genreIds.add(GENRE_ALIASES[alias]);
      return " ";
    });
  }

  // --- Word by word: single-word genres and people ---------------------------
  const tokens = rest.split(/\s+/).filter(Boolean);
  const leftover: string[] = [];
  let name: string[] | null = null;

  const finishName = () => {
    if (name && name.length) result.people.push(name.join(" "));
    name = null;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const word = clean(token);
    const endsWithComma = /,$/.test(token);

    if (PERSON_INTRO.has(word)) {
      finishName();
      if (word === "directed" && clean(tokens[i + 1] ?? "") === "by") i++;
      name = [];
      continue;
    }

    if (word in GENRE_ALIASES) {
      finishName();
      genreIds.add(GENRE_ALIASES[word]);
      continue;
    }

    if (name) {
      if (NAME_STOP.has(word)) {
        finishName();
        leftover.push(token);
        continue;
      }
      if ((word === "and" || word === "&") && name.length) {
        // "with Ryan Gosling and Emma Stone": start the next name.
        finishName();
        name = [];
        continue;
      }
      const bare = token.replace(/^[^\p{L}\p{N}'.-]+|[^\p{L}\p{N}'.-]+$/gu, "");
      if (bare) name.push(bare);
      if (endsWithComma) {
        finishName();
        name = [];
      }
      continue;
    }

    leftover.push(token);
  }
  finishName();

  result.genreIds = [...genreIds];

  const recognised =
    result.genreIds.length > 0 || result.people.length > 0 || from !== undefined || to !== undefined;
  const textWords = recognised ? leftover.filter((t) => !FILLER.has(clean(t))) : leftover;
  result.text = textWords.join(" ").replace(/\s+/g, " ").replace(/^[,\s]+|[,\s]+$/g, "").trim();

  return result;
}
