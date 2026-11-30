import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  budgetFailures,
  formatBytes,
  landingBudgetFailures,
} from "./budget-rules";

function runBudget(
  directory: string,
  initialBytes: number,
  landingBytes = 1_000_000,
) {
  return spawnSync(process.execPath, ["scripts/budget.mjs"], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      BUDGET_DIR: directory,
      BUDGET_INITIAL_BYTES: String(initialBytes),
      BUDGET_LANDING_BYTES: String(landingBytes),
      BUDGET_TOTAL_BYTES: "1000000",
    },
  });
}

describe("JavaScript budget", () => {
  it("passes at the measured budget and fails above it", () => {
    const budget = { initialBytes: 1000, totalBytes: 2000 };

    expect(budgetFailures(1000, 2000, budget)).toEqual([]);
    expect(budgetFailures(1001, 2000, budget).join(" ")).toContain("initial");
    expect(budgetFailures(1000, 2001, budget).join(" ")).toContain("total");
  });

  it("reports sizes in kilobytes", () => {
    expect(formatBytes(1536)).toBe("1.5 kB");
  });

  it("fails the landing gate above its own budget", () => {
    const budget = { initialBytes: 1000 };

    expect(landingBudgetFailures(1000, budget)).toEqual([]);
    expect(landingBudgetFailures(1001, budget).join(" ")).toContain(
      "landing",
    );
  });

  it("fails the gate on a deliberately oversized landing chunk", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-budget-"));
    try {
      mkdirSync(join(directory, "assets"));
      writeFileSync(
        join(directory, "index.html"),
        '<link rel="modulepreload" href="/assets/main.js">',
      );
      writeFileSync(
        join(directory, "assets", "main.js"),
        'import "./oversized.js";\n',
      );
      writeFileSync(
        join(directory, "assets", "oversized.js"),
        `export const padding = "${randomBytes(30_000).toString("base64")}";\n`,
      );

      const failed = runBudget(directory, 1_000_000, 1000);
      expect(failed.status, failed.stderr).toBe(1);
      expect(`${failed.stdout}${failed.stderr}`).toContain("landing");

      const passed = runBudget(directory, 1_000_000, 1_000_000);
      expect(passed.status, passed.stderr).toBe(0);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("fails the gate on a deliberately oversized import", () => {
    const directory = mkdtempSync(join(tmpdir(), "address-block-budget-"));
    try {
      mkdirSync(join(directory, "assets"));
      writeFileSync(
        join(directory, "index.html"),
        '<link rel="modulepreload" href="/assets/main.js">',
      );
      writeFileSync(
        join(directory, "assets", "main.js"),
        'import "./oversized.js";\n',
      );
      writeFileSync(
        join(directory, "assets", "oversized.js"),
        `export const padding = "${randomBytes(30_000).toString("base64")}";\n`,
      );

      const failed = runBudget(directory, 1000);
      expect(failed.status, failed.stderr).toBe(1);
      expect(`${failed.stdout}${failed.stderr}`).toContain("initial");

      const passed = runBudget(directory, 1_000_000);
      expect(passed.status, passed.stderr).toBe(0);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
