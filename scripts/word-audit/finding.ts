const HARD_RULES = [
  "length",
  "offensive",
  "homophone",
  "phoneme",
  "pronunciation",
  "letter",
  "prefix",
  "plural",
  "spelling",
  "number",
  "name",
] as const;

const SOFT_RULES = ["ambiguous", "hard-spelling"] as const;

export type HardRule = (typeof HARD_RULES)[number];
export type SoftRule = (typeof SOFT_RULES)[number];
type Rule = HardRule | SoftRule;

export interface Finding {
  rule: Rule;
  severity: "hard" | "soft";
  words: string[];
  detail: string;
}

export interface HardFinding extends Finding {
  rule: HardRule;
  severity: "hard";
}

export interface SoftFinding extends Finding {
  rule: SoftRule;
  severity: "soft";
}

export function hardFinding(
  rule: HardRule,
  words: readonly string[],
  detail: string,
): HardFinding {
  return { rule, severity: "hard", words: [...words], detail };
}

export function softFinding(
  rule: SoftRule,
  words: readonly string[],
  detail: string,
): SoftFinding {
  return { rule, severity: "soft", words: [...words], detail };
}

export function wordsKey(words: readonly string[]): string {
  return [...words].sort().join("\t");
}

export function findingKey(finding: Finding): string {
  return [finding.rule, wordsKey(finding.words)].join("\t");
}

export function hardFindings(findings: readonly Finding[]): HardFinding[] {
  return findings.filter(
    (finding): finding is HardFinding => finding.severity === "hard",
  );
}

export function softFindings(findings: readonly Finding[]): SoftFinding[] {
  return findings.filter(
    (finding): finding is SoftFinding => finding.severity === "soft",
  );
}

const RULE_ORDER: readonly Rule[] = [...HARD_RULES, ...SOFT_RULES];

function compareFindings(first: Finding, second: Finding): number {
  const rule = RULE_ORDER.indexOf(first.rule) - RULE_ORDER.indexOf(second.rule);
  if (rule !== 0) {
    return rule;
  }
  const words = first.words.join("\t").localeCompare(second.words.join("\t"));
  if (words !== 0) {
    return words;
  }
  return first.detail.localeCompare(second.detail);
}

export function sortFindings(findings: readonly Finding[]): Finding[] {
  const seen = new Set<string>();
  return [...findings]
    .sort(compareFindings)
    .filter((finding) => {
      const key = findingKey(finding);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
}
