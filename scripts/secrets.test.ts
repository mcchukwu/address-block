import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const script = join(root, "scripts/secrets.mjs");
const fakeKey = ["AIza", "A".repeat(35)].join("");

function git(directory: string, ...args: string[]): string {
  return execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function createRepo(): string {
  const directory = mkdtempSync(join(tmpdir(), "address-block-secrets-"));
  git(directory, "init", "-q");
  git(directory, "config", "user.email", "test@example.com");
  git(directory, "config", "user.name", "Test");
  return directory;
}

function commit(directory: string, content: string, message: string): void {
  writeFileSync(join(directory, "config.ts"), content);
  git(directory, "add", "-A");
  git(directory, "commit", "-qm", message);
}

function scan(directory: string) {
  return spawnSync(process.execPath, [script], {
    cwd: directory,
    encoding: "utf8",
  });
}

function output(result: ReturnType<typeof scan>): string {
  return `${result.stdout}${result.stderr}`;
}

describe("secret scan", () => {
  it("passes on the repository history", () => {
    const result = scan(root);
    expect(result.status, output(result)).toBe(0);
  });

  it("passes on a clean history", () => {
    const directory = createRepo();
    try {
      commit(directory, "export const value = 1;\n", "clean");
      const result = scan(directory);
      expect(result.status, output(result)).toBe(0);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("fails on a planted fake key", () => {
    const directory = createRepo();
    try {
      commit(
        directory,
        `export const apiKey = "${fakeKey}";\n`,
        "plant a key",
      );
      const result = scan(directory);
      expect(result.status, output(result)).toBe(1);
      expect(output(result)).toContain("config.ts");
      expect(output(result)).not.toContain(fakeKey);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("fails after the planted key is removed", () => {
    const directory = createRepo();
    try {
      commit(
        directory,
        `export const apiKey = "${fakeKey}";\n`,
        "plant a key",
      );
      commit(directory, "export const value = 1;\n", "remove the key");
      const result = scan(directory);
      expect(result.status, output(result)).toBe(1);
      expect(output(result)).toContain("config.ts");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
