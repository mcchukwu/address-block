import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { stubGoogleMaps } from "./support";

const WORDS = encodeCellAddress(cellIdFor({ lat: 6.6, lng: 3.5 })).words.join(
  ".",
);
const UNAVAILABLE = "The map needs a connection. The words do not.";

declare global {
  interface Window {
    __mapsQuota?: boolean;
  }
}

async function expectUnavailable(page: Page): Promise<void> {
  const alert = page.getByRole("alert").filter({ hasText: "Map unavailable" });
  await expect(alert).toBeVisible({ timeout: 15_000 });
  await expect(alert).toContainText(UNAVAILABLE);
  await expect(page.getByTestId("cell-address")).toHaveText(WORDS);
}

test.describe("map failure", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("a slow Maps bootstrap is not reported as unavailable", async ({
    page,
  }) => {
    const stub = readFileSync(
      join(process.cwd(), "e2e", "google-maps.stub.js"),
      "utf8",
    );
    await page.route("https://maps.googleapis.com/**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: `window.setTimeout(function () {\n${stub}\n}, 250);`,
      }),
    );
    await page.goto("/");
    await page.getByRole("link", { name: "Open the map" }).click();
    await expect(page.getByTestId("map-host")).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(() => typeof window.__map?.getCenter === "function"),
      )
      .toBe(true);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("the unavailable panel stays inside the body margin", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.route("https://maps.googleapis.com/**", (route) =>
      route.abort("failed"),
    );
    await page.goto(`/${WORDS}`);
    await expectUnavailable(page);

    const panel = page
      .getByRole("alert")
      .filter({ hasText: "Map unavailable" })
      .locator("div")
      .first();
    const box = await panel.boundingBox();
    if (box === null) throw new Error("no unavailable panel");

    expect(box.x).toBeGreaterThanOrEqual(16);
    expect(box.x + box.width).toBeLessThanOrEqual(320 - 16);
  });

  test("the unavailable state shows the brand mark once", async ({ page }) => {
    await page.route("https://maps.googleapis.com/**", (route) =>
      route.abort("failed"),
    );
    await page.goto(`/${WORDS}`);
    await expectUnavailable(page);

    await expect(page.locator('[data-brand-mark="mark"]')).toHaveCount(1);
  });

  test("a blocked Maps script keeps the words and copy usable, then retries", async ({
    page,
  }) => {
    await page.route("https://maps.googleapis.com/**", (route) =>
      route.abort("failed"),
    );
    await page.goto(`/${WORDS}`);
    await expectUnavailable(page);

    await page.getByTestId("copy-address").click();
    await expect(page.getByTestId("copy-status")).toHaveText(
      "Address copied.",
    );
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      WORDS,
    );

    await page.unroute("https://maps.googleapis.com/**");
    await stubGoogleMaps(page);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect
      .poll(() =>
        page.evaluate(() => typeof window.__map?.getCenter === "function"),
      )
      .toBe(true);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByTestId("cell-address")).toHaveText(WORDS);
  });

  test("a Maps quota error keeps the words and copy usable", async ({
    page,
  }) => {
    await stubGoogleMaps(page);
    await page.addInitScript(() => {
      window.__mapsQuota = true;
    });
    await page.goto(`/${WORDS}`);
    await expectUnavailable(page);

    await page.getByTestId("copy-address").click();
    await expect(page.getByTestId("copy-status")).toHaveText(
      "Address copied.",
    );
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      WORDS,
    );
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
