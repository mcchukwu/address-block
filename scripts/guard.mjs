import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SELF = "scripts/guard.mjs";
const forbidden = /\b(?:angular|abiso)\b/i;

const tracked = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
}).split("\0").filter(Boolean);

const offenders = [];
for (const file of tracked) {
  if (file === SELF) {
    continue;
  }

  let bytes;
  try {
    bytes = readFileSync(file);
  } catch {
    continue;
  }

  if (bytes.includes(0)) {
    continue;
  }

  if (forbidden.test(bytes.toString("utf8"))) {
    offenders.push(file);
  }
}

if (offenders.length > 0) {
  console.error(`Forbidden legacy names in:\n${offenders.join("\n")}`);
  process.exit(1);
}

console.log(`guard: ${tracked.length - 1} tracked files clean`);
