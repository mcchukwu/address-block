import { expect, test } from "@playwright/test";
import { brand } from "../app/brand";
import { expectNoAxeViolations, stubGoogleMaps } from "./support";

const HEADING = "This cell has no words.";

test("a wrong address renders the 404 page", async ({ page }) => {
  await page.goto("/not-a-code");
  await expect(page.getByTestId("not-found")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING }),
  ).toBeVisible();
  await expect(page.getByTestId("map-host")).toHaveCount(0);
  await expect(page.getByTestId("site-footer")).toBeVisible();
  await expect(page).toHaveTitle(`${brand.name}: Page not found`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex",
  );
  await expectNoAxeViolations(page);
});

test("an unknown path renders the 404 page", async ({ page }) => {
  await page.goto("/no/such/page");
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING }),
  ).toBeVisible();
  await expect(page.getByTestId("map-host")).toHaveCount(0);
});

test("the 404 page fits a narrow screen and returns to the map", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/not-a-code");

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.getByTestId("not-found-map").click();
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/map");
});
