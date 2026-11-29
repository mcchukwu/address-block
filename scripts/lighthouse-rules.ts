export const LIGHTHOUSE_THRESHOLDS = {
  performance: 0.85,
  accessibility: 1,
  "best-practices": 0.9,
  seo: 0.9,
} as const;

export type LighthouseCategory = keyof typeof LIGHTHOUSE_THRESHOLDS;

export function lighthouseFailures(
  scores: Partial<Record<LighthouseCategory, number>>,
): string[] {
  return Object.entries(LIGHTHOUSE_THRESHOLDS).flatMap(
    ([category, threshold]) => {
      const score = scores[category as LighthouseCategory];
      if (typeof score !== "number") {
        return [`${category} score is missing`];
      }
      return score >= threshold
        ? []
        : [
            `${category} ${Math.round(score * 100)} is below ${Math.round(
              threshold * 100,
            )}`,
          ];
    },
  );
}
