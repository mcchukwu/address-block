import {
  LIGHTHOUSE_THRESHOLDS,
  lighthouseFailures,
} from "./lighthouse-rules";

const PASSING = {
  performance: LIGHTHOUSE_THRESHOLDS.performance,
  accessibility: LIGHTHOUSE_THRESHOLDS.accessibility,
  "best-practices": LIGHTHOUSE_THRESHOLDS["best-practices"],
  seo: LIGHTHOUSE_THRESHOLDS.seo,
};

describe("Lighthouse mobile thresholds", () => {
  it("requires 95 or higher in every category", () => {
    expect(LIGHTHOUSE_THRESHOLDS).toEqual({
      performance: 0.95,
      accessibility: 0.95,
      "best-practices": 0.95,
      seo: 0.95,
    });
  });

  it("passes at every threshold", () => {
    expect(lighthouseFailures(PASSING)).toEqual([]);
  });

  it("fails each category below its threshold", () => {
    for (const category of [
      "performance",
      "accessibility",
      "best-practices",
      "seo",
    ] as const) {
      const scores = { ...PASSING, [category]: 0 };
      expect(lighthouseFailures(scores).join(" "), category).toContain(
        category,
      );
    }
  });

  it("fails when a category is missing", () => {
    expect(
      lighthouseFailures({
        performance: PASSING.performance,
        accessibility: PASSING.accessibility,
        seo: PASSING.seo,
      }).join(" "),
    ).toContain("best-practices");
  });
});
