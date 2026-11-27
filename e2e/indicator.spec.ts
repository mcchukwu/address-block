import { expect, test, type Page } from "@playwright/test";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "../spec/grid-2";
import { expectNoAxeViolations, openMap } from "./support";

function ringFor(cellId: string): number[][] {
  const bounds = cellBoundsFor(cellId);
  return [
    [bounds.west, bounds.south],
    [bounds.east, bounds.south],
    [bounds.east, bounds.north],
    [bounds.west, bounds.north],
    [bounds.west, bounds.south],
  ];
}

function expectedRing(point: { lat: number; lng: number }): number[][] {
  return ringFor(cellIdFor(point));
}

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

async function clickAt(
  page: Page,
  point: { lat: number; lng: number },
): Promise<void> {
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
}

test("the indicator points at an off-screen cell and brings it back", async ({
  page,
}) => {
  await openMap(page);
  await page.waitForTimeout(400);
  const start = await page.evaluate(() => window.__map.getCenter());
  if (!start) throw new Error("no map center");
  await clickAt(page, start);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  const selected = await page.evaluate(
    () => window.__gridLog.selected?.geometry.coordinates,
  );

  await page.evaluate((point) => {
    window.__map.panTo(point.lat + 0.01, point.lng);
  }, start);
  await page.waitForTimeout(400);

  const indicator = page.getByTestId("cell-indicator");
  await expect(indicator).toBeVisible();
  await expect(indicator).toHaveAttribute(
    "aria-label",
    /off screen to the south/,
  );
  const angle = Number(await indicator.getAttribute("data-angle"));
  expect(Math.abs(angle - 180)).toBeLessThan(1);
  const box = await indicator.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await expectNoAxeViolations(page);

  await indicator.focus();
  await page.keyboard.press("Enter");
  await expect(indicator).toHaveCount(0);
  await expect
    .poll(async () => near(await page.evaluate(() => window.__map.getCenter()), cellCenterFor(cellIdFor(start))))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual(selected);
});

test("a near-edge selection recenters and a centre selection does not", async ({
  page,
}) => {
  await openMap(page);
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.__map.getCenter());
  if (!before) throw new Error("no map center");

  const centre = { lat: before.lat + 0.00002, lng: before.lng + 0.00002 };
  await clickAt(page, centre);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await page.waitForTimeout(400);
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), before),
  ).toBe(true);
  await expect(page.getByTestId("cell-indicator")).toHaveCount(0);

  const edge = { lat: before.lat, lng: before.lng + 0.0005 };
  await clickAt(page, edge);
  await expect
    .poll(() =>
      page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
    )
    .toEqual([expectedRing(edge)]);
  await expect
    .poll(async () =>
      near(
        await page.evaluate(() => window.__map.getCenter()),
        cellCenterFor(cellIdFor(edge)),
      ),
    )
    .toBe(true);
  await expect(page.getByTestId("cell-indicator")).toHaveCount(0);
});

test("a user drag cancels the in-flight nudge", async ({ page }) => {
  await openMap(page);
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.__map.getCenter());
  if (!before) throw new Error("no map center");
  const beforeCenters = await page.evaluate(
    () => window.__mapStats.centers.length,
  );
  const edge = { lat: before.lat, lng: before.lng + 0.0005 };
  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
    window.__map.dragStart();
  }, edge);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__mapStats.centers.length)).toBe(
    beforeCenters,
  );
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), before),
  ).toBe(true);
});

test("a new selection cancels the previous edge nudge", async ({ page }) => {
  await openMap(page);
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => window.__map.getCenter());
  if (!before) throw new Error("no map center");
  const edge = { lat: before.lat, lng: before.lng + 0.0005 };
  const centre = { lat: before.lat + 0.00002, lng: before.lng + 0.00002 };
  await page.evaluate(
    (points) => {
      window.__map.clickAt(points.edge.lat, points.edge.lng);
      setTimeout(() => {
        window.__map.clickAt(points.centre.lat, points.centre.lng);
      }, 60);
    },
    { edge, centre },
  );
  await expect
    .poll(() =>
      page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
    )
    .toEqual([expectedRing(centre)]);
  await page.waitForTimeout(600);
  expect(
    near(
      await page.evaluate(() => window.__map.getCenter()),
      cellCenterFor(cellIdFor(edge)),
    ),
  ).toBe(false);
});
