import { execFileSync } from "node:child_process";
import { copyFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(packageRoot, "../..");
const tsc = join(repoRoot, "node_modules", "typescript", "bin", "tsc");

rmSync(join(packageRoot, "dist"), { recursive: true, force: true });
execFileSync(process.execPath, [tsc, "-p", join(packageRoot, "tsconfig.json")], {
  stdio: "inherit",
});
copyFileSync(
  join(repoRoot, "spec", "bands-2.json"),
  join(packageRoot, "dist", "bands-2.json"),
);
