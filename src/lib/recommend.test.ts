import { describe, expect, it } from "vitest";
import { recommend } from "./recommend";
import { SAMPLE_MOVIES } from "./data/sampleMovies";
import type { Ratings } from "./types";

const byTitle = (title: string) => {
  const movie = SAMPLE_MOVIES.find((m) => m.title === title);
  if (!movie) throw new Error(`No sample movie called ${title}`);
  return movie;
};

function run(ratings: Ratings) {
  const ratedIds = new Set(Object.keys(ratings).map(Number));
  return recommend(
    ratings,
    SAMPLE_MOVIES.filter((m) => ratedIds.has(m.id)),
    SAMPLE_MOVIES,
  );
}

describe("recommend", () => {
  it("returns nothing until the user loves something", () => {
    expect(run({})).toEqual([]);
    expect(run({ [byTitle("Drive").id]: 3 })).toEqual([]);
    expect(run({ [byTitle("Drive").id]: 1 })).toEqual([]);
  });

  it("never recommends a movie the user already rated", () => {
    const ratings: Ratings = { [byTitle("Drive").id]: 5, [byTitle("La La Land").id]: 4 };
    const ids = run(ratings).map((r) => r.movie.id);
    expect(ids).not.toContain(byTitle("Drive").id);
    expect(ids).not.toContain(byTitle("La La Land").id);
  });

  it("recommends a director's other films to a fan", () => {
    const recs = run({ [byTitle("Arrival").id]: 5, [byTitle("Prisoners").id]: 5 });
    const top = recs.slice(0, 3).map((r) => r.movie.title);
    expect(top).toEqual(expect.arrayContaining(["Blade Runner 2049"]));
    const br = recs.find((r) => r.movie.title === "Blade Runner 2049");
    expect(br?.reason).toBe("Also directed by Denis Villeneuve");
  });

  it("explains a pick by the rated movie that drove it", () => {
    const recs = run({ [byTitle("Whiplash").id]: 5 });
    const laLaLand = recs.find((r) => r.movie.title === "La La Land");
    expect(laLaLand?.because.movie.title).toBe("Whiplash");
    expect(laLaLand?.because.stars).toBe(5);
  });

  it("pushes down movies like ones the user disliked", () => {
    const loved = run({ [byTitle("John Wick").id]: 5 });
    const mixed = run({ [byTitle("John Wick").id]: 5, [byTitle("Hereditary").id]: 1 });
    const rank = (recs: typeof loved, title: string) => recs.findIndex((r) => r.movie.title === title);
    const getOutLoved = rank(loved, "Get Out");
    const getOutMixed = rank(mixed, "Get Out");
    expect(getOutMixed === -1 || (getOutLoved !== -1 && getOutMixed >= getOutLoved)).toBe(true);
  });
});
