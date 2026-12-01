import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { CITY_ZOOM } from "../app/map/start-view";
import { openMap, stubPosition } from "./support";

const LAGOS = { lat: 6.5244, lng: 3.3792 };
const APPROXIMATE = { lat: 48.86, lng: 2.35 };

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

function pathname(page: Page): string {
  return new URL(page.url()).pathname.slice(1);
}

async function selectCell(
  page: Page,
  point: { lat: number; lng: number },
): Promise<string> {
  const cell = cellIdFor(point);
  const words = encodeCellAddress(cell).words.join(".");
  await page.evaluate((center) => {
    window.__map.clickAt(center.lat, center.lng);
  }, cellCenterFor(cell));
  await expect.poll(() => pathname(page)).toBe(words);
  return words;
}

async function waitForCentered(
  page: Page,
  point: { lat: number; lng: number },
): Promise<void> {
  await expect
    .poll(async () => near(await page.evaluate(() => window.__map.getCenter()), point))
    .toBe(true);
}

test("a clean visit opens at the host position and writes no address to the URL", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.clear());
  await stubPosition(page, APPROXIMATE);
  await openMap(page, { clean: true });

  await expect.poll(() => pathname(page)).toBe("map");
  await expect(page.getByTestId("cell-address")).toHaveCount(0);
  await expect(page.getByTestId("address-hint")).toBeVisible();
  expect(await page.evaluate(() => window.__gridLog.selected)).toBeNull();
  await expect
    .poll(async () =>
      near(
        await page.evaluate(() => window.__map.getCenter()),
        APPROXIMATE,
      ),
    )
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(CITY_ZOOM);
});

test("brand home resumes the last selected cell and centers it", async ({
  page,
}) => {
  await openMap(page);
  const target = cellIdFor({
    lat: LAGOS.lat + 0.0002,
    lng: LAGOS.lng + 0.0002,
  });
  const words = await selectCell(page, cellCenterFor(target));

  await page.evaluate(() => window.__map.panTo(0, 0));
  await waitForCentered(page, { lat: 0, lng: 0 });

  await page.getByTestId("brand-home").click();
  await expect.poll(() => pathname(page)).toBe(words);
  await waitForCentered(page, cellCenterFor(target));
  expect(await page.evaluate(() => window.__gridLog.selected !== null)).toBe(
    true,
  );
});

test("the navigation map link resumes the last selected cell and centers it", async ({
  page,
}) => {
  await openMap(page);
  const target = cellIdFor({
    lat: LAGOS.lat + 0.0002,
    lng: LAGOS.lng + 0.0002,
  });
  const words = await selectCell(page, cellCenterFor(target));

  await page.evaluate(() => window.__map.panTo(0, 0));
  await waitForCentered(page, { lat: 0, lng: 0 });

  await page.getByTestId("nav-trigger").click();
  await page.getByTestId("nav-map").click();
  await expect.poll(() => pathname(page)).toBe(words);
  await waitForCentered(page, cellCenterFor(target));
  expect(await page.evaluate(() => window.__gridLog.selected !== null)).toBe(
    true,
  );
});
