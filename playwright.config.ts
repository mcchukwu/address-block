import { defineConfig, devices } from "@playwright/test";
import { brand } from "./app/brand.ts";

const siteOrigin = `https://${brand.domain}`;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  testIgnore: ["shots.spec.ts"],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: "http://127.0.0.1:5273",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: `E2E_CACHE=1 VITE_MAPS_API_KEY=test-key VITE_MAPS_MAP_ID_LIGHT=light-map VITE_MAPS_MAP_ID_DARK=light-map VITE_SITE_ORIGIN=${siteOrigin} npm run dev -- --host 127.0.0.1 --port 5273 --strictPort`,
      url: "http://127.0.0.1:5273",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `VITE_MAPS_API_KEY=test-key VITE_MAPS_MAP_ID_LIGHT=light-map VITE_MAPS_MAP_ID_DARK=light-map VITE_SITE_ORIGIN=${siteOrigin} npm run build && npx vite preview --outDir build/client --host 127.0.0.1 --port 4273 --strictPort`,
      url: "http://127.0.0.1:4273",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: "node e2e/fixtures/serve.mjs",
      url: "http://127.0.0.1:5274/embed-host.html",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["Pixel 5"],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
});
