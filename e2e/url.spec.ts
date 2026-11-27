import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress, formatBase32 } from "../spec/address";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "../spec/grid";
import { openMap } from "./support";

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

function pathname(page: Page): string {
  return new URL(page.url()).pathname.slice(1);
}

async function selectCentre(page: Page): Promise<{
  point: { lat: number; lng: number };
  code: string;
  words: readonly [string, string, string, string];
}> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  const address = encodeCellAddress(cellIdFor(point));
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  return {
    point,
    code: formatBase32(address.base32),
    words: address.words,
  };
}

async function waitForMap(page: Page): Promise<void> {
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.grid !== null))
    .toBe(true);
}

test("selection updates the URL with replace and reload restores it", async ({
  page,
}) => {
  await openMap(page);
  const beforeHistory = await page.evaluate(() => history.length);
  const selected = await selectCentre(page);
  expect(pathname(page)).toMatch(CODE);
  expect(pathname(page)).toBe(selected.code);
  expect(await page.evaluate(() => history.length)).toBe(beforeHistory);

  await page.reload();
  await waitForMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join(" "),
  );
  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual([ringFor(cellIdFor(selected.point))]);
  await expect
    .poll(async () => {
      const center = await page.evaluate(() => window.__map.getCenter());
      if (!center) return false;
      const target = cellCenterFor(cellIdFor(selected.point));
      return (
        Math.abs(center.lat - target.lat) < 1e-9 &&
        Math.abs(center.lng - target.lng) < 1e-9
      );
    })
    .toBe(true);
});

test("dotted words redirect to the canonical base32 URL", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);
  await page.goto(`/${selected.words.join(".")}`);
  await waitForMap(page);
  await expect
    .poll(() => pathname(page), { timeout: 10_000 })
    .toBe(selected.code);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join(" "),
  );
});

test("lowercase and unformatted base32 canonicalises", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);
  const loose = selected.code.replaceAll("-", "").toLowerCase();
  await page.goto(`/${loose}`);
  await waitForMap(page);
  await expect
    .poll(() => pathname(page), { timeout: 10_000 })
    .toBe(selected.code);
});

test("an invalid code shows a panel error and leaves the cell unselected", async ({
  page,
}) => {
  await openMap(page);
  await page.goto("/not-a-code");
  await waitForMap(page);
  await expect(page.getByTestId("address-panel")).toContainText(
    "That cell address is not valid.",
  );
  expect(await page.evaluate(() => window.__gridLog.selected)).toBeNull();
  expect(pathname(page)).toBe("not-a-code");
});
