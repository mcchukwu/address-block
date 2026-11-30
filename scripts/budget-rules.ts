export interface Budget {
  initialBytes: number;
  totalBytes: number;
}

// Measured from the production build before this gate was added. A feature
// that needs more JavaScript raises the number in the same change. The
// interactive proof marquee measured 240.2 kB total when it was added.
export const JAVASCRIPT_BUDGET: Budget = {
  initialBytes: 150_000,
  totalBytes: 245_000,
};

// The prerendered landing page is the entry chunk for most visitors. It is
// measured on its own, so map code can never hide inside the app budget.
// Measured at 149.8 kB when the landing page was added.
export const LANDING_JAVASCRIPT_BUDGET = {
  initialBytes: 155_000,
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
