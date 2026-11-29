export interface Budget {
  initialBytes: number;
  totalBytes: number;
}

// Measured from the production build before this gate was added. A feature
// that needs more JavaScript raises the number in the same change.
export const JAVASCRIPT_BUDGET: Budget = {
  initialBytes: 150_000,
  totalBytes: 240_000,
};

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
