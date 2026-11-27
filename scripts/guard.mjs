import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { inspect } from "./guard-rules.ts";

const tracked = execFileSync("git", ["ls-files", "-z"], {
  encoding: "utf8",
}).split("\0").filter(Boolean);

const offenders = [];
let scanned = 0;

for (const file of tracked) {
  let bytes;
  try {
    bytes = readFileSync(file);
  } catch {
    continue;
  }

  if (bytes.includes(0)) {
    continue;
  }

  scanned += 1;
  const violations = inspect(file, bytes.toString("utf8"));
  if (violations.length > 0) {
    offenders.push({ file, violations });
  }
}

if (offenders.length > 0) {
  for (const { file, violations } of offenders) {
    const details = violations.map((violation) => violation.detail).join("; ");
    console.error(`${file}: ${details}`);
  }
  process.exit(1);
}

console.log(`guard: ${scanned} tracked files clean`);
