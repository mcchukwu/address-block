import { expect, test } from "@playwright/test";
import { brand } from "../app/brand";
import {
  expectContentEdgesOnGrid,
  expectNoPageScroll,
  openMap,
} from "./support";

for (const width of [320, 390, 1440]) {
  test(`content fits and stays on the 4 px grid at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openMap(page);
    await expectNoPageScroll(page);
    await expectContentEdgesOnGrid(page, '[data-testid="address-panel"]');
  });
}

test("the document carries the brand config", async ({ page }) => {
  await openMap(page);
  await expect(page).toHaveTitle(brand.name);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    brand.tagline,
  );
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/favicon.ico",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/apple-touch-icon.png",
  );
  await expect(
    page.getByTestId("map-header").locator('[data-brand-mark="mark"]'),
  ).toBeVisible();
});
