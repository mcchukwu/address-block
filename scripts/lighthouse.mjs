import { existsSync } from "node:fs";
import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import { preview } from "vite";
import {
  LIGHTHOUSE_THRESHOLDS,
  lighthouseFailures,
} from "./lighthouse-rules.ts";

const outDir = "build/client";
const url = "http://127.0.0.1:4274/";

if (!existsSync(`${outDir}/index.html`)) {
  process.stderr.write("lighthouse: run npm run build first\n");
  process.exit(1);
}

const server = await preview({
  preview: { host: "127.0.0.1", port: 4274, strictPort: true, outDir },
  logLevel: "error",
});

let chrome;
let failures;
try {
  const bundledChrome = chromium.executablePath();
  chrome = await launch({
    chromePath:
      process.env.CHROME_PATH ||
      (existsSync(bundledChrome) ? bundledChrome : undefined),
    chromeFlags: [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
  });
  const result = await lighthouse(url, {
    port: chrome.port,
    output: "json",
    logLevel: "error",
    onlyCategories: Object.keys(LIGHTHOUSE_THRESHOLDS),
    // The gate measures our shell. Maps tiles and the SDK are third-party
    // network whose key and availability are not stable in CI.
    blockedUrlPatterns: [
      "*://maps.googleapis.com/*",
      "*://maps.gstatic.com/*",
      "*://places.googleapis.com/*",
    ],
    formFactor: "mobile",
    screenEmulation: {
      mobile: true,
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      disabled: false,
    },
    throttlingMethod: "simulate",
  });
  if (!result) {
    throw new Error("Lighthouse returned no result");
  }
  const scores = Object.fromEntries(
    Object.entries(result.lhr.categories).map(([name, category]) => [
      name,
      category.score ?? 0,
    ]),
  );
  process.stdout.write(
    `lighthouse: ${Object.entries(scores)
      .map(([name, score]) => `${name} ${Math.round(score * 100)}`)
      .join(", ")}\n`,
  );
  failures = lighthouseFailures(scores);
} catch (error) {
  failures = [error instanceof Error ? error.message : String(error)];
} finally {
  chrome?.kill();
  server.httpServer.closeAllConnections?.();
  server.httpServer.close();
}

if (failures.length > 0) {
  for (const failure of failures) {
    process.stderr.write(`lighthouse: ${failure}\n`);
  }
  process.exit(1);
}
process.exit(0);
