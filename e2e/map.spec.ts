import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress, formatBase32 } from "../spec/address";
import { cellBoundsFor, cellIdFor } from "../spec/grid";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectTouchTargets,
  openMap,
} from "./support";

const CODE = /^[0-9A-Z*~$=]{5}-[0-9A-Z*~$=]{5}-[0-9A-Z*~$=]$/;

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

async function readGrid(page: Page): Promise<{
  horizontal: number[];
  vertical: number[];
}> {
  return page.evaluate(() => {
    const grid = window.__gridLog.grid;
    if (!grid) {
      return { horizontal: [], vertical: [] };
    }
    const lines = grid.geometry.coordinates;
    return {
      horizontal: lines
        .filter((line) => line[0][1] === line[1][1])
        .map((line) => line[0][1]),
      vertical: lines
        .filter((line) => line[0][0] === line[1][0])
        .map((line) => line[0][0]),
    };
  });
}

test("cold load shows the map and the empty address panel", async ({ page }) => {
  await openMap(page);
  await expect(page.getByTestId("address-panel")).toContainText(
    "Select a 3 m cell on the map to get its cell address.",
  );
  await expect(page.locator("h1")).toHaveCount(1);
});

test("hover outlines exactly the cell under the pointer and clears on leave", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Hover is pointer-only.");
  await openMap(page);
  const gridBefore = await page.evaluate(
    () => window.__gridLog.grid?.geometry.coordinates,
  );
  const addsBefore = await page.evaluate(() => window.__gridLog.gridAdds);
  const box = await page.getByTestId("map-host").boundingBox();
  if (!box) throw new Error("map host has no box");

  await page.mouse.move(
    box.x + box.width / 2 + 40,
    box.y + box.height * 0.3 + 20,
  );
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.hover !== null))
    .toBe(true);
  const point = await page.evaluate(() => window.__gridLog.hoverPoint);
  const hover = await page.evaluate(() => window.__gridLog.hover);
  if (!point) throw new Error("no hover point");
  expect(hover?.geometry.coordinates).toEqual([expectedRing(point)]);
  const hoverStyle = await page.evaluate(() => window.__gridLog.hoverStyle);
  expect(hoverStyle?.fillOpacity).toBeGreaterThan(0);
  expect(hoverStyle?.strokeWeight).toBeLessThan(2.3);
  expect(
    await page.evaluate(() => window.__gridLog.grid?.geometry.coordinates),
  ).toEqual(gridBefore);
  expect(await page.evaluate(() => window.__gridLog.gridAdds)).toBe(addsBefore);

  await page.mouse.move(box.x + box.width + 10, box.y + box.height + 10);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.hover === null))
    .toBe(true);
});

test("a touch does not create a hover cell", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile only.");
  await openMap(page);
  const box = await page.getByTestId("map-host").boundingBox();
  if (!box) throw new Error("map host has no box");
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__gridLog.hover)).toBeNull();
});

test("a click near the viewport centre selects without moving the camera", async ({
  page,
}) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");
  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);

  const selected = await page.evaluate(
    () => window.__gridLog.selected?.geometry.coordinates,
  );
  expect(selected).toEqual([expectedRing(center)]);
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), center),
  ).toBe(true);
  const expected = encodeCellAddress(cellIdFor(center));
  await expect(page.getByTestId("cell-address")).toHaveText(
    expected.words.join(" "),
  );
  await expect(page.getByTestId("short-code")).toHaveText(
    formatBase32(expected.base32),
  );
  const path = new URL(page.url()).pathname.slice(1);
  expect(path).toMatch(CODE);
  expect(path).toBe(formatBase32(expected.base32));
});

test("selection survives a pan", async ({ page }) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");
  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  const selected = await page.evaluate(
    () => window.__gridLog.selected?.geometry.coordinates,
  );
  const url = page.url();
  await page.evaluate((point) => {
    window.__map.panTo(point.lat + 0.01, point.lng);
  }, center);
  await page.waitForTimeout(400);
  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual(selected);
  expect(page.url()).toBe(url);
});

test("keyboard selects the centre cell", async ({ page }) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");
  const host = page.getByTestId("map-host");
  await host.focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual([expectedRing(center)]);
});

test("grid lines stay geographic through pan and zoom", async ({ page }) => {
  await openMap(page);
  const initial = await readGrid(page);
  expect(initial.horizontal.length).toBeGreaterThan(0);
  expect(initial.vertical.length).toBeGreaterThan(0);
  expect(initial.vertical.length).toBeLessThan(500);

  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");
  await page.evaluate((point) => window.__map.panTo(point.lat, point.lng), {
    lat: center.lat,
    lng: center.lng + 0.00005,
  });
  await page.waitForTimeout(400);
  const nearView = await readGrid(page);
  expect(
    nearView.horizontal.filter((lat) => initial.horizontal.includes(lat)).length,
  ).toBeGreaterThan(0);
  expect(
    nearView.vertical.filter((lng) => initial.vertical.includes(lng)).length,
  ).toBeGreaterThan(0);

  await page.evaluate(() => window.__map.setZoom(19));
  await page.waitForTimeout(400);
  const zoomed = await readGrid(page);
  expect(zoomed.horizontal.length).toBeGreaterThan(nearView.horizontal.length);
  for (const lat of nearView.horizontal) {
    expect(zoomed.horizontal).toContain(lat);
  }
  await page.evaluate(() => window.__map.setZoom(18));
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__gridLog.visible)).toBe(false);
  await page.evaluate(() => window.__map.setZoom(20));
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
});

test("map type switches the grid stroke", async ({ page }) => {
  await openMap(page);
  const expected = {
    satellite: "rgba(255, 255, 255, 0.30)",
    terrain: "rgba(20, 83, 45, 0.22)",
    roadmap: "rgba(15, 23, 42, 0.16)",
  } as const;
  for (const [type, stroke] of Object.entries(expected)) {
    await page.evaluate((next) => window.__map.setMapType(next), type);
    await expect
      .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
      .toBe(stroke);
  }
});

test("a viewport crossing ±180 draws grid lines on both sides", async ({
  page,
}) => {
  await openMap(page);
  await page.evaluate(() => window.__map.panTo(0, 179.9995));
  await page.waitForTimeout(400);
  const vertical = await readGrid(page);
  expect(vertical.vertical.some((lng) => lng > 179)).toBe(true);
  expect(vertical.vertical.some((lng) => lng < -179)).toBe(true);
});

test("the map has no horizontal scroll, small targets or axe violations", async ({
  page,
}) => {
  await openMap(page);
  for (const width of [320, 360, 390, 412, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoHorizontalScroll(page);
    await expectTouchTargets(page, 44);
  }
  await expectNoAxeViolations(page);
});

test("the panel leaves the map attribution strip clear", async ({ page }) => {
  await openMap(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const gap = await page.evaluate(() => {
    const map = document
      .querySelector<HTMLElement>('[data-testid="map-host"]')
      ?.getBoundingClientRect();
    const panel = document
      .querySelector<HTMLElement>('[data-testid="address-panel"]')
      ?.getBoundingClientRect();
    return map && panel ? map.bottom - panel.bottom : -1;
  });
  expect(gap).toBeGreaterThanOrEqual(48);
});

