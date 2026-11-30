import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const clean = ["amber", "bluff", "crisp"];
const bad = [...clean, "damn"];

function setup(directory: string): void {
  const data = join(directory, "data");
  mkdirSync(join(data, "ldnoobw"), { recursive: true });
  writeFileSync(join(data, "ldnoobw", "en"), "damn\n");
  writeFileSync(join(data, "ldnoobw", "es"), "trio\n");
  writeFileSync(
    join(data, "cmudict.dict"),
    [
      "amber AE M B ER",
      "bluff B L AH F",
      "crisp K R IH S P",
      "damn D AE M",
      "",
    ].join("\n"),
  );
  writeFileSync(join(data, "names.txt"), "tesla\n");
  writeFileSync(join(data, "us-uk.txt"), "color colour\n");
  writeFileSync(join(data, "ambiguous.txt"), "bank\n");
}

function run(
  directory: string,
  words: string[],
  args: string[] = [],
): SpawnSyncReturns<string> {
  writeFileSync(join(directory, "words.txt"), `${words.join("\n")}\n`);
  return spawnSync(
    process.execPath,
    ["scripts/word-audit/cli.mjs", ...args],
    {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        WORDS_LIST: join(directory, "words.txt"),
        WORDS_DATA: join(directory, "data"),
        WORDS_REPORT: join(directory, "report.txt"),
        WORDS_FLAGGED: join(directory, "flagged.txt"),
        WORDS_BASELINE: join(directory, "baseline.txt"),
      },
    },
  );
}

describe("word audit command", () => {
  it("passes a clean list and writes both files", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-word-audit-"));
    try {
      setup(directory);
      const result = run(directory, clean);

      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain("PASS");
      expect(readFileSync(join(directory, "report.txt"), "utf8")).toContain(
        "Result: PASS",
      );
      expect(existsSync(join(directory, "flagged.txt"))).toBe(true);
      expect(readFileSync(join(directory, "flagged.txt"), "utf8")).toBe("");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("fails a list with a planted offensive word and writes the word", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-word-audit-"));
    try {
      setup(directory);
      const result = run(directory, bad);

      expect(result.status, result.stderr).toBe(1);
      expect(result.stdout).toContain("FAIL");
      expect(result.stdout).toContain("1 new");
      expect(readFileSync(join(directory, "report.txt"), "utf8")).toContain(
        "offensive",
      );
      expect(readFileSync(join(directory, "flagged.txt"), "utf8")).toContain(
        "damn",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("allows known findings from the baseline", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-word-audit-"));
    try {
      setup(directory);
      writeFileSync(join(directory, "baseline.txt"), "offensive\tdamn\n");

      const result = run(directory, bad);

      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain("FAIL");
      expect(result.stdout).toContain("1 known");
      expect(result.stdout).toContain("0 new");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("writes a baseline that the next run accepts", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-word-audit-"));
    try {
      setup(directory);

      const written = run(directory, bad, ["--write-baseline"]);
      expect(written.status, written.stderr).toBe(0);
      expect(readFileSync(join(directory, "baseline.txt"), "utf8")).toContain(
        "offensive\tdamn",
      );

      const checked = run(directory, bad);
      expect(checked.status, checked.stderr).toBe(0);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
