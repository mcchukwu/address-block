import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { QUICK_START, SAMPLE_OUTPUT } from "../app/developers/content";

const root = process.cwd();

function buildPackageIfNeeded(): void {
  if (existsSync(join(root, "packages/npm/dist/address-2.js"))) {
    return;
  }
  const result = spawnSync(
    process.execPath,
    ["packages/npm/scripts/build.mjs"],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr);
  }
}

describe("developers snippets", () => {
  it("runs the npm quick start in the package fixture", () => {
    buildPackageIfNeeded();
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", QUICK_START],
      { cwd: join(root, "packages/npm"), encoding: "utf8" },
    );

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim()).toBe(SAMPLE_OUTPUT);
  });

  it("serves the embed script the snippet points at", () => {
    expect(existsSync(join(root, "public/embed.js"))).toBe(true);
  });
});
