import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  checkPins,
  checkRelease,
  publishCommands,
  readPlan,
  registryInstalls,
} from "./release-rules";

const root = process.cwd();
const read = (file: string): string => readFileSync(join(root, file), "utf8");
const json = <T>(file: string): T => JSON.parse(read(file)) as T;

interface Pins {
  release: string;
  grid: { version: string; files: Record<string, string> };
  address: { version: string; files: Record<string, string> };
}

describe("release", () => {
  it("preflights 0.1.0 with the grid v2 vectors pinned", () => {
    const pins = json<Pins>("spec/pins.json");
    expect(pins.release).toBe("0.1.0");
    expect(pins.grid.version).toBe("grid-2");
    expect(pins.grid.files["grid-vectors-3.json"]).toBe(
      "a0bcbc8ef100aa69ad4ef67f49756947100e40ad9e1823d484b05f61621fc54a",
    );
    expect(pins.grid.files["grid-vectors-4.json"]).toBe(
      "51ef60765ecd97ad4a58d4c88a69910d92db6021bd360f12641618d0fe620502",
    );
    expect(checkRelease(root, "v0.1.0")).toEqual([]);
  });

  it("fails when a pinned vector changes", () => {
    const pins = json<Pins>("spec/pins.json");
    pins.grid.files["grid-vectors-4.json"] = "0".repeat(64);
    expect(checkPins(root, pins)).toContain(
      "grid-vectors-4.json hash does not match the pin",
    );
  });

  it("fails when the release tag does not match the package version", () => {
    expect(checkRelease(root, "v0.2.0")).toContain(
      "tag v0.2.0 does not match version 0.1.0",
    );
  });

  it("publishes with provenance and releases Go by its module tag", () => {
    const plan = readPlan(root);
    const commands = publishCommands().map(
      (step) => `${step.command} ${step.args.join(" ")}`,
    );
    expect(commands).toContain("npm publish --provenance --access public");
    expect(commands).toContain("dart pub publish --force");
    expect(plan.goTag).toBe("spec/v0.1.0");
    expect(registryInstalls(plan)).toEqual({
      npm: "npm install address-block@0.1.0",
      dart: "dart pub add address_block:0.1.0",
      go: "go install github.com/mcchukwu/address-block/spec/cmd/verify-2@v0.1.0",
    });
  });

  it("dry run publishes nothing and passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "address-block-release-"));
    const bin = join(dir, "bin");
    const marker = join(dir, "published");
    mkdirSync(bin);
    for (const name of ["npm", "dart", "git"]) {
      const file = join(bin, name);
      writeFileSync(
        file,
        `#!/bin/sh\nprintf called >> "${marker}"\nexit 1\n`,
      );
      chmodSync(file, 0o755);
    }
    const result = spawnSync(
      process.execPath,
      ["scripts/release.mjs", "--dry-run", "--tag", "v0.1.0"],
      {
        cwd: root,
        encoding: "utf8",
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH ?? ""}`,
        },
      },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain("release: dry run for 0.1.0");
    expect(result.stdout).toContain("address-block@0.1.0");
    expect(result.stdout).toContain("address_block 0.1.0");
    expect(result.stdout).toContain(
      "github.com/mcchukwu/address-block/spec@v0.1.0",
    );
    expect(existsSync(marker)).toBe(false);
  });

  it("runs the release dry run in the check gate", () => {
    const pkg = json<{ scripts: Record<string, string> }>("package.json");
    expect(pkg.scripts["release:dry"]).toBe(
      "node scripts/release.mjs --dry-run",
    );
    expect(pkg.scripts.check).toContain("npm run release:dry");
  });

  it("releases on a tag push through trusted publishing with no long lived tokens", () => {
    const workflow = read(".github/workflows/release.yml");
    expect(workflow).toMatch(/tags:\s*\n\s*-\s*["']?v\*/);
    expect(workflow).toMatch(/id-token:\s*write/);
    expect(workflow).toMatch(/contents:\s*write/);
    expect(workflow).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN|PUB_TOKEN|secrets\./);
    expect(workflow).toContain("dart pub publish --dry-run");
    expect(workflow).toContain("npm pack --dry-run");
    expect(workflow).toContain("node scripts/release.mjs --publish");
    expect(workflow).toContain("node scripts/release.mjs --smoke");
    expect(workflow).toMatch(/dry_run:[\s\S]*?default:\s*true/);
  });
});
