import { expect, test, type Page } from "@playwright/test";
import { brand } from "../app/brand";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

interface MarkerLog {
  count: number;
  visible: boolean;
  position: { lat: number; lng: number } | null;
  title: string;
  svg: boolean;
  kind: string;
}

declare global {
  interface Window {
    __markerLog: MarkerLog;
  }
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

async function selectCentre(page: Page): Promise<string> {
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) {
    throw new Error("no map center");
  }
  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  return cellIdFor(center);
}

async function setZoom(page: Page, zoom: number): Promise<void> {
  await page.evaluate((next) => window.__map.setZoom(next), zoom);
}

function marker(page: Page) {
  return page.getByTestId("selected-cell-marker");
}

test("the marker appears below the grid zoom and hides at or above it", async ({
  page,
}) => {
  await openMap(page);
  await selectCentre(page);
  await expect
    .poll(() => page.evaluate(() => window.__markerLog.count))
    .toBeGreaterThan(0);
  await expect(marker(page)).toHaveCount(0);

  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();
  const log = await page.evaluate(() => window.__markerLog);
  expect(log.kind).toBe("advanced");
  expect(log.svg).toBe(true);
  expect(log.title).toContain(brand.name);

  await setZoom(page, 19);
  await expect(marker(page)).toHaveCount(0);

  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();
});

test("the marker position equals the selected cell centre", async ({ page }) => {
  await openMap(page);
  const cell = await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  const position = await page.evaluate(() => window.__markerLog.position);
  expect(near(position, cellCenterFor(cell))).toBe(true);
});

test("tapping the marker zooms to the cell", async ({ page }) => {
  await openMap(page);
  const cell = await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  await marker(page).click();
  await expect
    .poll(async () =>
      near(
        await page.evaluate(() => window.__map.getCenter()),
        cellCenterFor(cell),
      ),
    )
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(19);
  await expect(marker(page)).toHaveCount(0);
});

test("keyboard activates the marker", async ({ page }) => {
  await openMap(page);
  const cell = await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  await marker(page).focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(async () =>
      near(
        await page.evaluate(() => window.__map.getCenter()),
        cellCenterFor(cell),
      ),
    )
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(19);
});

test("activation respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMap(page);
  const cell = await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  const centers = await page.evaluate(
    () => window.__mapStats.centers.length,
  );
  await marker(page).click();
  expect(await page.evaluate(() => window.__mapStats.centers.length)).toBe(
    centers + 1,
  );
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), cellCenterFor(cell)),
  ).toBe(true);
});

test("the marker is a branded waving flag", async ({ page }) => {
  await openMap(page);
  await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  const flag = marker(page).locator('[data-marker-part="flag"]');
  await expect(flag).toHaveCount(1);

  const style = await marker(page).evaluate((element) => {
    const part = element.querySelector<SVGElement>('[data-marker-part="flag"]');
    if (!part) {
      throw new Error("The marker flag is missing");
    }
    return {
      colour: getComputedStyle(element).color,
      fill: getComputedStyle(part).fill,
      animation: getComputedStyle(part).animationName,
    };
  });
  expect(style.fill).toBe(style.colour);
  expect(style.animation).toBe("marker-flag-wave");
});

test("the flag rests under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMap(page);
  await selectCentre(page);
  await setZoom(page, 18);
  await expect(marker(page)).toBeVisible();

  const animation = await marker(page)
    .locator('[data-marker-part="flag"]')
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("none");
});

test("the marker appears whenever the grid is hidden", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openMap(page);
  await selectCentre(page);
  await expect(marker(page)).toHaveCount(0);

  await page.getByTestId("nav-trigger").click();
  await page.getByTestId("settings-trigger").click();
  await page.getByRole("switch", { name: "Show grid" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("settings-panel")).toBeHidden();
  await expect(marker(page)).toBeVisible();

  await page.getByTestId("nav-trigger").click();
  await page.getByTestId("settings-trigger").click();
  await page.getByRole("switch", { name: "Show grid" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("settings-panel")).toBeHidden();
  await expect(marker(page)).toHaveCount(0);
});
