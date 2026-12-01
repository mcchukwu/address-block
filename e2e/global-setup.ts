import { chromium } from "@playwright/test";
import { SAMPLE_ADDRESS } from "../app/sample-address";
import { stubGoogleMaps } from "./support";

const DEV_URL = "http://127.0.0.1:5273";

/**
 * The first visit to the map compiles its route and dependencies. With a cold
 * dev server cache that can take longer than a test's 5 s expect timeout, so
 * warm it once outside the test clock.
 */
export default async function warmMapRoute(): Promise<void> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await stubGoogleMaps(page);
    await page.goto(`${DEV_URL}/${SAMPLE_ADDRESS}`, { timeout: 120_000 });
    await page.getByTestId("map-host").waitFor({
      state: "visible",
      timeout: 120_000,
    });
  } finally {
    await browser.close();
  }
}
