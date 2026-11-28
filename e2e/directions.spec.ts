import { expect, test, type Page } from "@playwright/test";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

const IOS_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function selectCentre(page: Page): Promise<string> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  const cell = cellIdFor(point);
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  return cell;
}

function destinationFor(cell: string): string {
  const point = cellCenterFor(cell);
  return encodeURIComponent(
    `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`,
  );
}

test.describe("directions", () => {
  test("orders providers for the desktop and opens each in a new tab", async ({
    page,
  }) => {
    await openMap(page);
    const cell = await selectCentre(page);
    const destination = destinationFor(cell);

    await page.getByRole("button", { name: "Directions" }).click();
    const sheet = page.getByTestId("action-sheet");
    const items = sheet.getByRole("link");
    const userAgent = await page.evaluate(() => navigator.userAgent);
    const expectedOrder = userAgent.includes("Android")
      ? ["Google Maps", "Waze", "Apple Maps"]
      : ["Google Maps", "Apple Maps", "Waze"];
    await expect(items).toHaveText(expectedOrder);

    const google = sheet.getByRole("link", { name: "Google Maps" });
    const apple = sheet.getByRole("link", { name: "Apple Maps" });
    const waze = sheet.getByRole("link", { name: "Waze" });

    await expect(google).toHaveAttribute(
      "href",
      `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
    );
    await expect(apple).toHaveAttribute(
      "href",
      `https://maps.apple.com/?daddr=${destination}`,
    );
    await expect(waze).toHaveAttribute(
      "href",
      `https://waze.com/ul?ll=${destination}&navigate=yes`,
    );

    for (const link of [google, apple, waze]) {
      await expect(link).toHaveAttribute("target", "_blank");
      const rel = await link.getAttribute("rel");
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }
  });
});

test.describe("directions on iOS", () => {
  test.use({ userAgent: IOS_USER_AGENT });

  test("puts Apple Maps first", async ({ page }) => {
    await openMap(page);
    await selectCentre(page);

    await page.getByRole("button", { name: "Directions" }).click();
    await expect(
      page.getByTestId("action-sheet").getByRole("link").first(),
    ).toHaveText("Apple Maps");
  });
});
