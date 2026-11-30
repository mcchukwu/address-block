import { findingKey, hardFindings, type Finding } from "./finding.ts";

const HEADER = [
  "# Known hard findings in the frozen word list.",
  "# The audit reports these for review and fails on findings not listed here.",
  "# This file can shrink. Never add a line to hide a new problem.",
  "# Regenerate with: npm run words:baseline",
  "",
].join("\n");

export function baselineText(findings: readonly Finding[]): string {
  const keys = hardFindings(findings).map(findingKey).sort();
  return `${HEADER}${keys.join("\n")}${keys.length > 0 ? "\n" : ""}`;
}

export function parseBaseline(text: string): Set<string> {
  return new Set(
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#")),
  );
}
