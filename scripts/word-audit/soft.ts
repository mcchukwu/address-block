import { softFinding, type Finding } from "./finding.ts";

const HARD_SPELLING_PATTERNS: readonly RegExp[] = [
  /^kn/,
  /^wr/,
  /^ps/,
  /^gn/,
  /^rh/,
  /^mn/,
  /mb$/,
  /mn$/,
  /bt$/,
  /gn$/,
  /ough/,
  /augh/,
  /eigh/,
  /igh/,
  /ph/,
  /wh/,
  /que$/,
  /gue$/,
  /^chr/,
  /^sch/,
];

export function softWordFindings(
  words: readonly string[],
  ambiguous: ReadonlySet<string>,
  hardSpellings: ReadonlySet<string> = new Set(),
): Finding[] {
  return words.flatMap((word) => {
    const lower = word.toLowerCase();
    const findings: Finding[] = [];
    if (ambiguous.has(lower)) {
      findings.push(
        softFinding("ambiguous", [word], `"${word}" has several common meanings`),
      );
    }
    if (
      hardSpellings.has(lower) ||
      HARD_SPELLING_PATTERNS.some((pattern) => pattern.test(lower))
    ) {
      findings.push(
        softFinding(
          "hard-spelling",
          [word],
          `"${word}" has a spelling that is hard to say from the letters`,
        ),
      );
    }
    return findings;
  });
}
