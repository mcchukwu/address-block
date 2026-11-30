import { baselineText, parseBaseline } from "./baseline.ts";
import { findingKey, hardFinding, softFinding } from "./finding.ts";
import { flaggedWords, formatReport, summarize } from "./report.ts";

const offensive = hardFinding(
  "offensive",
  ["damn"],
  '"damn" appears in the English offensive word list',
);
const ambiguous = softFinding(
  "ambiguous",
  ["bank"],
  '"bank" has several common meanings',
);

describe("word audit report", () => {
  it("fails when a hard finding is not in the baseline", () => {
    const summary = summarize([offensive, ambiguous], new Set());

    expect(summary.result).toBe("FAIL");
    expect(summary.hard).toBe(1);
    expect(summary.known).toBe(0);
    expect(summary.fresh).toBe(1);
    expect(summary.soft).toBe(1);
  });

  it("passes the gate when every hard finding is known", () => {
    const summary = summarize(
      [offensive],
      new Set([findingKey(offensive)]),
    );

    expect(summary.result).toBe("FAIL");
    expect(summary.known).toBe(1);
    expect(summary.fresh).toBe(0);
  });

  it("passes a clean list", () => {
    expect(summarize([ambiguous], new Set()).result).toBe("PASS");
  });

  it("writes the summary and every finding to the report", () => {
    const report = formatReport({
      list: "spec/words-3.txt",
      words: ["bank", "damn"],
      findings: [offensive, ambiguous],
      baseline: new Set(),
    });

    expect(report).toContain("Result: FAIL");
    expect(report).toContain("Hard findings: 1 (1 new, 0 known)");
    expect(report).toContain("Soft flags: 1");
    expect(report).toContain("## Hard");
    expect(report).toContain("offensive");
    expect(report).toContain("## Soft");
    expect(report).toContain('"bank"');
  });

  it("marks known findings in the report", () => {
    const report = formatReport({
      list: "spec/words-3.txt",
      words: ["damn"],
      findings: [offensive],
      baseline: new Set([findingKey(offensive)]),
    });

    expect(report).toContain("known");
  });

  it("lists each flagged word once", () => {
    expect(flaggedWords([offensive, ambiguous])).toEqual(["bank", "damn"]);
  });

  it("round trips the baseline file", () => {
    const text = baselineText([offensive, ambiguous]);
    const baseline = parseBaseline(text);

    expect(baseline.has(findingKey(offensive))).toBe(true);
    expect(baseline.has(findingKey(ambiguous))).toBe(false);
    expect(text).toContain("Never add a line to hide a new problem");
  });
});
