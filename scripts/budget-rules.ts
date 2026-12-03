export interface Budget {
  initialBytes: number;
  totalBytes: number;
}

// Measured from the production build before this gate was added. A feature
// that needs more JavaScript raises the number in the same change. The trust
// pages and their footer links measured 248.5 kB total when they were added.
// The Vercel Analytics client measured 150.5 kB initial and 251.3 kB total.
// The developers page and its interactive cell explorer brought it to 257.4 kB.
// The status page brought it to 261.9 kB.
export const JAVASCRIPT_BUDGET: Budget = {
  initialBytes: 151_000,
  totalBytes: 262_000,
};

// The prerendered landing page is the entry chunk for most visitors. It is
// measured on its own, so map code can never hide inside the app budget.
// Measured at 149.8 kB when the landing page was added and 155.1 kB when the
// trust page links reached the footer. The analytics client brought it to
// 158.0 kB.
export const LANDING_JAVASCRIPT_BUDGET = {
  initialBytes: 159_000,
};

export function landingBudgetFailures(
  initialBytes: number,
  budget: { initialBytes: number } = LANDING_JAVASCRIPT_BUDGET,
): string[] {
  return initialBytes > budget.initialBytes
    ? [
        `landing JavaScript ${formatBytes(initialBytes)} exceeds ${formatBytes(
          budget.initialBytes,
        )}`,
      ]
    : [];
}

export function formatBytes(bytes: number): string {
  return `${(bytes / 1000).toFixed(1)} kB`;
}

export function budgetFailures(
  initialBytes: number,
  totalBytes: number,
  budget: Budget = JAVASCRIPT_BUDGET,
): string[] {
  const failures: string[] = [];
  if (initialBytes > budget.initialBytes) {
    failures.push(
      `initial JavaScript ${formatBytes(initialBytes)} exceeds ${formatBytes(
        budget.initialBytes,
      )}`,
    );
  }
  if (totalBytes > budget.totalBytes) {
    failures.push(
      `total JavaScript ${formatBytes(totalBytes)} exceeds ${formatBytes(
        budget.totalBytes,
      )}`,
    );
  }
  return failures;
}
