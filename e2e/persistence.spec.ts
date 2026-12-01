import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "../spec/grid-2";
import { CITY_ZOOM } from "../app/map/start-view";
import { openMap, stubPosition } from "./support";

const STORE_KEY = "address-block:store";
const WORDS = /^[a-z]+(?:\.[a-z]+){3}$/;
const APPROXIMATE = { lat: 48.86, lng: 2.35 };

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

async function waitForMap(page: Page): Promise<void> {
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          window.__gridLog?.grid !== null &&
          typeof window.__map?.getCenter === "function",
      ),
    )
    .toBe(true);
}

test("a clean visit opens at the host position without selecting a cell", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.clear());
  await stubPosition(page, APPROXIMATE);
  await openMap(page, { clean: true });

  await expect
    .poll(async () =>
      near(await page.evaluate(() => window.__map.getCenter()), APPROXIMATE),
    )
    .toBe(true);
  expect(await page.evaluate(() => window.__map.getZoom())).toBe(CITY_ZOOM);
  expect(await page.evaluate(() => window.__gridLog.selected)).toBeNull();
  expect(new URL(page.url()).pathname).toBe("/map");
});

test("a stored selection puts its dotted words in the URL", async ({ page }) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");
  const words = encodeCellAddress(cellIdFor(center)).words.join(".");
  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);

  await page.goto("/map");
  await waitForMap(page);
  await expect
    .poll(() => new URL(page.url()).pathname.slice(1), { timeout: 10_000 })
    .toBe(words);
  await expect(page.getByTestId("cell-address")).toHaveText(words);
});

test("a URL code beats the stored selection and camera", async ({ page }) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");

  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  expect(new URL(page.url()).pathname.slice(1)).toMatch(WORDS);

  const urlCell = cellIdFor({ lat: center.lat + 0.002, lng: center.lng + 0.002 });
  const words = encodeCellAddress(urlCell).words.join(".");
  await page.goto(`/${words}`);
  await waitForMap(page);

  await expect(page.getByTestId("address-panel")).toContainText(
    words,
  );
  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual([ringFor(urlCell)]);
  await expect
    .poll(async () => near(await page.evaluate(() => window.__map.getCenter()), cellCenterFor(urlCell)))
    .toBe(true);
});

test("selection and camera survive reload", async ({ page }) => {
  await openMap(page);
  const center = await page.evaluate(() => window.__map.getCenter());
  if (!center) throw new Error("no map center");

  await page.evaluate((point) => {
    window.__map.clickAt(point.lat, point.lng);
  }, center);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  const words = encodeCellAddress(cellIdFor(center)).words;

  const moved = { lat: center.lat + 0.0002, lng: center.lng + 0.0002 };
  await page.evaluate((point) => {
    window.__map.panTo(point.lat, point.lng);
    window.__map.setZoom(19);
  }, moved);

  await expect
    .poll(() =>
      page.evaluate(
        ({ key, point }) => {
          const raw = localStorage.getItem(key);
          if (!raw) return false;
          const camera = JSON.parse(raw).state?.camera;
          return (
            camera !== null &&
            camera !== undefined &&
            camera.zoom === 19 &&
            Math.abs(camera.center.lat - point.lat) < 1e-9 &&
            Math.abs(camera.center.lng - point.lng) < 1e-9
          );
        },
        { key: STORE_KEY, point: moved },
      ),
    )
    .toBe(true);

  await page.reload();
  await waitForMap(page);

  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("address-panel")).toContainText(
    words.join("."),
  );
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), moved),
  ).toBe(true);
  expect(await page.evaluate(() => window.__map.getZoom())).toBe(19);
});
