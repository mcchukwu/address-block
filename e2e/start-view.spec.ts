import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { minZoomForViewport } from "../app/map/map-bounds";
import { CITY_ZOOM } from "../app/map/start-view";
import { openMap, stubPosition } from "./support";

const STORE_KEY = "address-block:store";
const APPROXIMATE = { lat: 48.86, lng: 2.35 };

declare global {
  interface Window {
    __geoRequests?: number;
  }
}

function pathname(page: Page): string {
  return new URL(page.url()).pathname;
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

async function storedView(page: Page): Promise<{
  selectedCell: string | null;
  camera: { center: { lat: number; lng: number }; zoom: number } | null;
} | null> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const state = JSON.parse(raw).state;
    return {
      selectedCell: state.selectedCell ?? null,
      camera: state.camera ?? null,
    };
  }, STORE_KEY);
}

test("a first visit opens at the host position without a geolocation prompt or stored view", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.clear();
    window.__geoRequests = 0;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: () => {
          window.__geoRequests = (window.__geoRequests ?? 0) + 1;
        },
      },
    });
  });
  await stubPosition(page, APPROXIMATE);
  await openMap(page, { clean: true });

  await expect
    .poll(() =>
      page.evaluate(() => window.__map.getCenter()),
    )
    .toEqual(APPROXIMATE);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(CITY_ZOOM);
  expect(pathname(page)).toBe("/map");
  expect(await page.evaluate(() => window.__gridLog.selected)).toBeNull();
  await expect(page.getByTestId("address-hint")).toBeVisible();
  expect(await page.evaluate(() => window.__geoRequests)).toBe(0);
  const stored = await storedView(page);
  expect(stored?.selectedCell ?? null).toBeNull();
  expect(stored?.camera ?? null).toBeNull();
});

test("a failed position lookup opens the world view with search focused", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.clear());
  await stubPosition(page, null);
  await openMap(page, { clean: true });

  const box = await page.getByTestId("map-host").boundingBox();
  if (!box) throw new Error("map host has no box");
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(minZoomForViewport(box.width, box.height));
  expect(
    near(await page.evaluate(() => window.__map.getCenter()), {
      lat: 0,
      lng: 0,
    }),
  ).toBe(true);
  await expect(page.getByTestId("search-input")).toBeFocused();
  expect(pathname(page)).toBe("/map");
  expect(await page.evaluate(() => window.__gridLog.selected)).toBeNull();
});

test("stored state beats the host position", async ({ page }) => {
  const cell = cellIdFor({ lat: 6.6, lng: 3.5 });
  const words = encodeCellAddress(cell).words.join(".");
  const camera = {
    center: { lat: 6.61, lng: 3.51 },
    zoom: 18,
  };
  await page.addInitScript(
    ({ key, selectedCell, savedCamera }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 5,
          state: {
            selectedCell,
            camera: savedCamera,
            saved: [],
          },
        }),
      );
    },
    { key: STORE_KEY, selectedCell: cell, savedCamera: camera },
  );
  await stubPosition(page, APPROXIMATE);
  await openMap(page, { clean: true });

  await expect
    .poll(async () =>
      near(await page.evaluate(() => window.__map.getCenter()), camera.center),
    )
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(camera.zoom);
  await expect(page.getByTestId("cell-address")).toHaveText(words);
  await expect.poll(() => pathname(page)).toBe(`/${words}`);
});

test("a URL code beats the host position", async ({ page }) => {
  const cell = cellIdFor({ lat: 6.6, lng: 3.5 });
  const words = encodeCellAddress(cell).words.join(".");
  await stubPosition(page, APPROXIMATE);
  await openMap(page);
  await page.goto(`/${words}`);

  await expect.poll(() => pathname(page)).toBe(`/${words}`);
  await expect(page.getByTestId("cell-address")).toHaveText(words);
  await expect
    .poll(async () =>
      near(
        await page.evaluate(() => window.__map.getCenter()),
        cellCenterFor(cell),
      ),
    )
    .toBe(true);
  const center = await page.evaluate(() => window.__map.getCenter());
  expect(near(center, APPROXIMATE)).toBe(false);
});
