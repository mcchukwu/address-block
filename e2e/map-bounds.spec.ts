import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { openMap, stubGoogleMaps } from "./support";

const TILE_SIZE = 256;
const MAX_LATITUDE = 85.0511287798066;

const SIZES = [
  [320, 568],
  [320, 900],
  [390, 700],
  [390, 844],
  [1440, 600],
  [1440, 900],
] as const;

function expectedMinZoom(width: number, height: number): number {
  return Math.max(
    0,
    Math.ceil(Math.log2(Math.max(width, height) / TILE_SIZE)),
  );
}

function mercatorY(latitude: number): number {
  const sin = Math.sin((latitude * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
}

function latitudeAtY(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}

function visibleLatitudeBounds(
  latitude: number,
  zoom: number,
  height: number,
): { south: number; north: number } {
  const world = TILE_SIZE * 2 ** zoom;
  const centre = mercatorY(latitude);
  const half = height / (2 * world);
  return {
    north: latitudeAtY(Math.max(0, centre - half)),
    south: latitudeAtY(Math.min(1, centre + half)),
  };
}

async function mapState(page: Page) {
  return page.evaluate(() => {
    const host = document.querySelector<HTMLElement>(
      '[data-testid="map-host"]',
    );
    return {
      center: window.__map.getCenter(),
      zoom: window.__map.getZoom(),
      options: window.__map.getOptions(),
      height: host?.clientHeight ?? 0,
    };
  });
}

test("the world fills the viewport when fully zoomed out at every size", async ({
  page,
}) => {
  await openMap(page);
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    const minimum = expectedMinZoom(width, height);
    await expect
      .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
      .toBe(minimum);
    expect(
      await page.evaluate(() => window.__map.getOptions()?.restriction),
      `${width}x${height} restriction`,
    ).toEqual({
      latLngBounds: {
        north: MAX_LATITUDE,
        south: -MAX_LATITUDE,
        west: -180,
        east: 180,
      },
      strictBounds: true,
    });

    await page.evaluate(() => {
      window.__map.setZoom(0);
      window.__map.panTo(90, 0);
    });
    await expect
      .poll(() => page.evaluate(() => window.__map.getZoom()))
      .toBe(minimum);

    const state = await mapState(page);
    expect(state.center, `${width}x${height} centre`).not.toBeNull();
    const visible = visibleLatitudeBounds(
      state.center?.lat ?? 0,
      state.zoom ?? 0,
      state.height,
    );
    expect(visible.north, `${width}x${height} north`).toBeLessThanOrEqual(
      MAX_LATITUDE + 1e-9,
    );
    expect(visible.south, `${width}x${height} south`).toBeGreaterThanOrEqual(
      -MAX_LATITUDE - 1e-9,
    );
  }
});

test("panning to either pole at every zoom never leaves the map", async ({
  page,
}) => {
  await openMap(page);
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    const minimum = expectedMinZoom(width, height);
    await expect
      .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
      .toBe(minimum);

    for (let zoom = minimum; zoom <= 22; zoom += 1) {
      await page.evaluate((next) => window.__map.setZoom(next), zoom);
      for (const pole of [90, -90]) {
        await page.evaluate((latitude) => window.__map.panTo(latitude, 0), pole);
        const state = await mapState(page);
        const label = `${width}x${height} zoom ${zoom} pole ${pole}`;
        expect(state.zoom, label).toBe(zoom);
        expect(state.center, label).not.toBeNull();
        const visible = visibleLatitudeBounds(
          state.center?.lat ?? 0,
          state.zoom ?? 0,
          state.height,
        );
        expect(visible.north, label).toBeLessThanOrEqual(
          MAX_LATITUDE + 1e-9,
        );
        expect(visible.south, label).toBeGreaterThanOrEqual(
          -MAX_LATITUDE - 1e-9,
        );
      }
    }
  }
});

test("resizing recomputes the minimum zoom and lifts the view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
    .toBe(3);
  await page.evaluate(() => window.__map.setZoom(3));

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
    .toBe(2);
  expect(await page.evaluate(() => window.__map.getZoom())).toBe(3);

  await page.setViewportSize({ width: 320, height: 2200 });
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
    .toBe(expectedMinZoom(320, 2200));
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(expectedMinZoom(320, 2200));

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions()?.minZoom))
    .toBe(3);
});

test("panning across the antimeridian still wraps", async ({ page }) => {
  await openMap(page);
  await page.evaluate(() => window.__map.setZoom(19));

  for (const longitude of [179.9995, -179.9995]) {
    await page.evaluate((next) => window.__map.panTo(0, next), longitude);
    const state = await mapState(page);
    expect(state.center?.lng).toBeCloseTo(longitude, 6);

    await expect
      .poll(() =>
        page.evaluate(() => {
          const grid = window.__gridLog.grid;
          if (!grid) {
            return false;
          }
          const vertical = grid.geometry.coordinates
            .filter((line) => line[0][0] === line[1][0])
            .map((line) => line[0][0]);
          return (
            vertical.some((lng) => lng > 179) &&
            vertical.some((lng) => lng < -179)
          );
        }),
      )
      .toBe(true);
  }
});

test("a pole address keeps its words and notes the map range", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  const cell = cellIdFor({ lat: 89.9, lng: 0 });
  const words = encodeCellAddress(cell).words.join(".");

  await stubGoogleMaps(page);
  await page.goto(`/${words}`);
  await expect(page.getByTestId("cell-address")).toHaveText(words);
  await expect(page.getByTestId("address-range-note")).toHaveText(
    "This spot is beyond the map's range.",
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("Map unavailable")).toHaveCount(0);

  await expect
    .poll(() => page.evaluate(() => window.__map.getCenter()))
    .not.toBeNull();
  const state = await mapState(page);
  expect(state.center?.lat).toBeLessThanOrEqual(MAX_LATITUDE + 1e-9);
  const visible = visibleLatitudeBounds(
    state.center?.lat ?? 0,
    state.zoom ?? 0,
    state.height,
  );
  expect(visible.north).toBeLessThanOrEqual(MAX_LATITUDE + 1e-9);
  expect(errors).toEqual([]);
});

test("an address inside the map range has no range note", async ({ page }) => {
  await openMap(page);
  await expect(page.getByTestId("cell-address")).toBeVisible();
  await expect(page.getByTestId("address-range-note")).toHaveCount(0);
});
