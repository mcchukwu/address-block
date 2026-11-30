import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { auditWords } from "./audit.ts";
import { baselineText, parseBaseline } from "./baseline.ts";
import { loadSources } from "./data.ts";
import { findingKey, hardFindings } from "./finding.ts";
import { flaggedWords, formatReport, summarize } from "./report.ts";

function display(path) {
  return relative(process.cwd(), path) || path;
}

function readList(path) {
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function main() {
  const args = new Set(process.argv.slice(2));
  const listPath = resolve(process.env.WORDS_LIST ?? "spec/words-3.txt");
  const dataPath = resolve(process.env.WORDS_DATA ?? "scripts/word-audit/data");
  const reportPath = resolve(process.env.WORDS_REPORT ?? "build/word-audit.txt");
  const flaggedPath = resolve(
    process.env.WORDS_FLAGGED ?? "build/word-audit-words.txt",
  );
  const baselinePath = resolve(
    process.env.WORDS_BASELINE ?? "scripts/word-audit/baseline.txt",
  );

  const words = readList(listPath);
  if (words.length === 0) {
    throw new Error(`word list is empty: ${listPath}`);
  }

  const findings = auditWords(words, loadSources(dataPath, words));
  const hard = hardFindings(findings);

  if (args.has("--write-baseline")) {
    mkdirSync(dirname(baselinePath), { recursive: true });
    writeFileSync(baselinePath, baselineText(findings));
    process.stdout.write(
      `word audit: wrote ${hard.length} known findings to ${display(baselinePath)}\n`,
    );
    return 0;
  }

  const baseline =
    !args.has("--no-baseline") && existsSync(baselinePath)
      ? parseBaseline(readFileSync(baselinePath, "utf8"))
      : new Set();
  const summary = summarize(findings, baseline);
  const current = new Set(hard.map(findingKey));
  const stale = [...baseline].filter((key) => !current.has(key)).length;

  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(
    reportPath,
    formatReport({
      list: display(listPath),
      words,
      findings,
      baseline,
    }),
  );

  const flagged = flaggedWords(findings);
  mkdirSync(dirname(flaggedPath), { recursive: true });
  writeFileSync(
    flaggedPath,
    flagged.length === 0 ? "" : `${flagged.join("\n")}\n`,
  );

  process.stdout.write(
    `word audit: ${summary.result} for ${display(listPath)}: ${words.length} words, ` +
      `${summary.hard} hard findings (${summary.known} known, ${summary.fresh} new), ` +
      `${summary.soft} soft flags\n`,
  );
  if (stale > 0) {
    process.stdout.write(
      `word audit: ${stale} baseline findings no longer occur\n`,
    );
  }
  process.stdout.write(`word audit: report ${display(reportPath)}\n`);
  process.stdout.write(`word audit: flagged words ${display(flaggedPath)}\n`);

  return summary.fresh > 0 ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  process.stderr.write(
    `word audit: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 2;
}
