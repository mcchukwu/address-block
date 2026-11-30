import { expect, test, type Page } from "@playwright/test";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

const GRID_ZOOM = 19;

function near(
  actual: { lat: number; lng: number } | null,
  expected: { lat: number; lng: number },
): boolean {
  return Boolean(
    actual &&
      Math.abs(actual.lat - expected.lat) < 1e-9 &&
      Math.abs(actual.lng - expected.lng) < 1e-9,
  );
}

async function center(page: Page): Promise<{ lat: number; lng: number }> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) {
    throw new Error("no map center");
  }
  return point;
}

async function zoomOutBelowGrid(page: Page): Promise<void> {
  await page.evaluate(() => window.__map.setZoom(18));
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(18);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(false);
}

test("a tap below the grid zoom eases to zoom 19 and centers the cell", async ({
  page,
}) => {
  await openMap(page);
  await zoomOutBelowGrid(page);
  const start = await center(page);
  const target = { lat: start.lat + 0.0008, lng: start.lng + 0.0008 };
  const cell = cellIdFor(target);
  const centersBefore = await page.evaluate(
    () => window.__mapStats.centers.length,
  );

  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, target);

  await expect
    .poll(async () => near(await center(page), cellCenterFor(cell)))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(GRID_ZOOM);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__mapStats.centers.length),
  ).toBeGreaterThan(centersBefore + 1);
});

test("a drag cancels the ease", async ({ page }) => {
  await openMap(page);
  await zoomOutBelowGrid(page);
  const start = await center(page);
  const target = { lat: start.lat + 0.0008, lng: start.lng + 0.0008 };
  const cell = cellIdFor(target);

  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
    window.setTimeout(() => window.__map.dragStart(), 80);
  }, target);
  await page.waitForTimeout(700);

  const stopped = await center(page);
  expect(near(stopped, start)).toBe(false);
  expect(near(stopped, cellCenterFor(cell))).toBe(false);
  const zoom = await page.evaluate(() => window.__map.getZoom());
  expect(zoom).toBeLessThan(GRID_ZOOM);
});

test("reduced motion jumps to the cell without animating", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMap(page);
  await zoomOutBelowGrid(page);
  const start = await center(page);
  const target = { lat: start.lat + 0.0008, lng: start.lng + 0.0008 };
  const cell = cellIdFor(target);
  const centersBefore = await page.evaluate(
    () => window.__mapStats.centers.length,
  );

  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, target);

  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(GRID_ZOOM);
  await expect
    .poll(async () => near(await center(page), cellCenterFor(cell)))
    .toBe(true);
  expect(await page.evaluate(() => window.__mapStats.centers.length)).toBe(
    centersBefore + 1,
  );
});

test("Check spot appears only at the grid zoom and above", async ({ page }) => {
  await openMap(page);
  const check = page.getByTestId("map-control-check-spot");
  await expect(check).toBeVisible();

  await page.evaluate(() => window.__map.setZoom(18));
  await expect(check).toHaveCount(0);

  await page.evaluate(() => window.__map.setZoom(19));
  await expect(check).toBeVisible();
});

test("Check spot toggles satellite at zoom 20 and restores the map type", async ({
  page,
}) => {
  await openMap(page);
  await expect(page.getByTestId("address-panel")).toContainText(
    "Exact spot, 3 m square",
  );
  await page.evaluate(() => {
    window.__map.setMapType("roadmap");
    window.__map.setZoom(19);
  });

  const check = page.getByTestId("map-control-check-spot");
  await expect(check).toBeVisible();
  await check.click();

  await expect
    .poll(() => page.evaluate(() => window.__map.getMapTypeId()))
    .toBe("satellite");
  expect(await page.evaluate(() => window.__map.getZoom())).toBe(20);

  await check.click();
  await expect
    .poll(() => page.evaluate(() => window.__map.getMapTypeId()))
    .toBe("roadmap");
});
