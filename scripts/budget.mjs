import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import {
  JAVASCRIPT_BUDGET,
  LANDING_JAVASCRIPT_BUDGET,
  budgetFailures,
  formatBytes,
  landingBudgetFailures,
} from "./budget-rules.ts";

const root = resolve(process.env.BUDGET_DIR ?? "build/client");

function bytesFor(file) {
  return gzipSync(readFileSync(file), { level: 9 }).length;
}

function assetPath(reference) {
  return resolve(root, reference.replace(/^\//, ""));
}

function referencesIn(source) {
  const found = [];
  for (const match of source.matchAll(/<(?:link|script)\b[^>]*>/g)) {
    const tag = match[0];
    const reference = /(?:href|src)="([^"]+\.js)"/.exec(tag)?.[1];
    if (!reference) {
      continue;
    }
    if (tag.startsWith("<link") && !/rel="modulepreload"/.test(tag)) {
      continue;
    }
    if (tag.startsWith("<script") && !/type="module"/.test(tag)) {
      continue;
    }
    if (reference.startsWith("/") || reference.startsWith(".")) {
      found.push(reference);
    }
  }
  for (const pattern of [
    /(?:^|[;\s])import\s*(?:[^"'`]*?\sfrom\s*)?["']([^"']+\.js)["']/g,
    /import\s*\(\s*["']([^"']+\.js)["']\s*\)/g,
  ]) {
    for (const match of source.matchAll(pattern)) {
      if (match[1]?.startsWith("/") || match[1]?.startsWith(".")) {
        found.push(match[1]);
      }
    }
  }
  return found;
}

function initialAssets(entry = "index.html") {
  const index = readFileSync(join(root, entry), "utf8");
  const assets = new Set();
  const queue = referencesIn(index).map(assetPath);
  while (queue.length > 0) {
    const file = queue.shift();
    if (!file || assets.has(file)) {
      continue;
    }
    assets.add(file);
    let source;
    try {
      source = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const reference of referencesIn(source)) {
      queue.push(resolve(dirname(file), reference.replace(/^\//, "")));
    }
  }
  return assets;
}

function allJavaScript() {
  const found = [];
  function walk(directory) {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) {
        walk(path);
      } else if (path.endsWith(".js")) {
        found.push(path);
      }
    }
  }
  walk(join(root, "assets"));
  return found;
}

function limit(name, fallback) {
  const parsed = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const landingFiles = initialAssets("index.html");
const appEntry = existsSync(join(root, "__spa-fallback.html"))
  ? "__spa-fallback.html"
  : "index.html";
const initialFiles = initialAssets(appEntry);
const totalFiles = allJavaScript();
if (
  landingFiles.size === 0 ||
  initialFiles.size === 0 ||
  totalFiles.length === 0
) {
  process.stderr.write("budget: no JavaScript found in the build\n");
  process.exit(1);
}
const landing = [...landingFiles].reduce(
  (sum, file) => sum + bytesFor(file),
  0,
);
const initial = [...initialFiles].reduce((sum, file) => sum + bytesFor(file), 0);
const total = totalFiles.reduce((sum, file) => sum + bytesFor(file), 0);
const landingBudget = {
  initialBytes: limit(
    "BUDGET_LANDING_BYTES",
    LANDING_JAVASCRIPT_BUDGET.initialBytes,
  ),
};
const budget = {
  initialBytes: limit("BUDGET_INITIAL_BYTES", JAVASCRIPT_BUDGET.initialBytes),
  totalBytes: limit("BUDGET_TOTAL_BYTES", JAVASCRIPT_BUDGET.totalBytes),
};
const failures = [
  ...landingBudgetFailures(landing, landingBudget),
  ...budgetFailures(initial, total, budget),
];

process.stdout.write(
  `budget: landing ${formatBytes(landing)} of ${formatBytes(
    landingBudget.initialBytes,
  )}, app initial ${formatBytes(initial)} of ${formatBytes(
    budget.initialBytes,
  )}, total ${formatBytes(total)} of ${formatBytes(budget.totalBytes)} (${relative(
    process.cwd(),
    root,
  )})\n`,
);

if (failures.length > 0) {
  for (const failure of failures) {
    process.stderr.write(`budget: ${failure}\n`);
  }
  process.exit(1);
}
