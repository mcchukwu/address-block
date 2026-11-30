import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { brand } from "../app/brand";

const root = process.cwd();
const read = (file: string): string => readFileSync(join(root, file), "utf8");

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

function readmeExample(): string {
  const block = /```js\n([\s\S]*?)```/.exec(read("README.md"));
  if (block === null) {
    throw new Error("README.md has no js code block.");
  }
  return block[1].trim();
}

describe("public repository files", () => {
  it("describes the project and links the spec", () => {
    const readme = read("README.md");
    expect(readme).toContain("# address-block");
    expect(readme).toContain("Four words for every 3 m cell on Earth.");
    expect(readme).toContain("spec/README.md");
    expect(readme).toContain("npm run dev");
    expect(readme).toContain("npm run check");
  });

  it("keeps the README example to five lines", () => {
    expect(readmeExample().split("\n")).toHaveLength(5);
  });

  it("runs the README example", () => {
    buildPackageIfNeeded();
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", readmeExample()],
      { cwd: join(root, "packages/npm"), encoding: "utf8" },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim()).toBe(
      "default jargon ninja patient 1WTYV9REM1T",
    );
  });

  it("ships the MIT license", () => {
    const license = read("LICENSE");
    expect(license.startsWith("MIT License")).toBe(true);
    expect(license).toContain("Permission is hereby granted");
    expect(license).toContain("The address-block authors");
  });

  it("gives a security contact", () => {
    const security = read("SECURITY.md");
    expect(security).toContain("security/advisories/new");
    expect(security).toContain("Do not open a public issue");
  });

  it("keeps the brand name out of technical files", () => {
    for (const file of [
      "README.md",
      "spec/README.md",
      "packages/npm/README.md",
      "packages/dart/README.md",
      "LICENSE",
      "spec/LICENSE",
      "packages/npm/LICENSE",
      "packages/dart/LICENSE",
      "SECURITY.md",
    ]) {
      expect(read(file), file).not.toContain(brand.name);
    }
  });

  it("shows the copyright, not a coming soon note, in the navigation", () => {
    const navigation = read("app/map/navigation.tsx");
    expect(navigation).toContain("© {new Date().getFullYear()} {brand.name}");
    expect(navigation).not.toMatch(/coming soon/i);
  });

  it("tells contributors how to check their work", () => {
    const contributing = read("CONTRIBUTING.md");
    expect(contributing).toContain("npm run check");
    expect(contributing).toContain("npm run e2e");
    expect(contributing).toContain("failing test");
  });

  it("runs the secret scan in CI on the full history", () => {
    const pkg = JSON.parse(read("package.json")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts.secrets).toBe("node scripts/secrets.mjs");
    expect(pkg.scripts.check).toContain("npm run secrets");

    const workflow = read(".github/workflows/ci.yml");
    expect(workflow).toMatch(/fetch-depth:\s*0/);
    expect(workflow).toMatch(/npm run secrets/);
  });

  it("keeps process and build files out of git", () => {
    const tracked = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "utf8",
    })
      .split("\0")
      .filter(Boolean);
    const processFiles = tracked.filter(
      (file) =>
        /^(?:\.agent|\.vercel|build|shots|test-results)(?:\/|$)/.test(file) ||
        /^\.env(?!\.example$)/.test(file),
    );
    expect(processFiles).toEqual([]);
  });

  it("keeps .gitignore free of duplicate entries", () => {
    const entries = read(".gitignore")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const duplicates = entries.filter(
      (entry, index) => entries.indexOf(entry) !== index,
    );
    expect(duplicates).toEqual([]);
  });
});
