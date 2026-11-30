import {
  findingKey,
  hardFindings,
  softFindings,
  type Finding,
} from "./finding.ts";

export interface Summary {
  result: "PASS" | "FAIL";
  hard: number;
  known: number;
  fresh: number;
  soft: number;
}

export interface ReportInput {
  list: string;
  words: readonly string[];
  findings: readonly Finding[];
  baseline?: ReadonlySet<string>;
}

export function summarize(
  findings: readonly Finding[],
  baseline: ReadonlySet<string> = new Set(),
): Summary {
  const hard = hardFindings(findings);
  const known = hard.filter((finding) => baseline.has(findingKey(finding)));
  return {
    result: hard.length === 0 ? "PASS" : "FAIL",
    hard: hard.length,
    known: known.length,
    fresh: hard.length - known.length,
    soft: softFindings(findings).length,
  };
}

export function flaggedWords(findings: readonly Finding[]): string[] {
  return [...new Set(findings.flatMap((finding) => finding.words))].sort();
}

function findingLine(
  finding: Finding,
  baseline: ReadonlySet<string>,
): string {
  const state =
    finding.severity === "hard"
      ? baseline.has(findingKey(finding))
        ? " (known)"
        : " (new)"
      : "";
  return `- ${finding.rule} [${finding.words.join(", ")}] ${finding.detail}${state}`;
}

export function formatReport(input: ReportInput): string {
  const baseline = input.baseline ?? new Set<string>();
  const summary = summarize(input.findings, baseline);
  const hard = hardFindings(input.findings);
  const soft = softFindings(input.findings);
  const hardLines =
    hard.length === 0
      ? ["None."]
      : hard.map((finding) => findingLine(finding, baseline));
  const softLines =
    soft.length === 0
      ? ["None."]
      : soft.map((finding) => findingLine(finding, baseline));

  return [
    "# Word list audit",
    "",
    `List: ${input.list}`,
    `Words: ${input.words.length}`,
    `Result: ${summary.result}`,
    `Hard findings: ${summary.hard} (${summary.fresh} new, ${summary.known} known)`,
    `Soft flags: ${summary.soft}`,
    "",
    "## Hard",
    "",
    ...hardLines,
    "",
    "## Soft",
    "",
    ...softLines,
    "",
  ].join("\n");
}
