import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress, formatBase32 } from "../spec/address-2";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

const WORDS = /^[a-z]+(?:\.[a-z]+){3}$/;
const PRODUCTION = "http://127.0.0.1:4273";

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
  url: string;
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
    url: address.words.join("."),
    words: address.words,
  };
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

test("selection updates the URL with the dotted words and reload restores it", async ({
  page,
}) => {
  await openMap(page);
  const beforeHistory = await page.evaluate(() => history.length);
  const selected = await selectCentre(page);
  expect(pathname(page)).toMatch(WORDS);
  expect(pathname(page)).toBe(selected.url);
  expect(await page.evaluate(() => history.length)).toBe(beforeHistory);

  await page.reload();
  await waitForMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join("."),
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

test("a base32 visit redirects to the canonical dotted words", async ({
  page,
}) => {
  await openMap(page);
  const selected = await selectCentre(page);
  await page.goto(`/${selected.code}`);
  await waitForMap(page);
  await expect
    .poll(() => pathname(page), { timeout: 10_000 })
    .toBe(selected.url);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join("."),
  );
});

test("lowercase and unformatted base32 canonicalises to the dotted words", async ({
  page,
}) => {
  await openMap(page);
  const selected = await selectCentre(page);
  const loose = selected.code.replaceAll("-", "").toLowerCase();
  await page.goto(`/${loose}`);
  await waitForMap(page);
  await expect
    .poll(() => pathname(page), { timeout: 10_000 })
    .toBe(selected.url);
});

test("mixed case dotted words canonicalise", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);
  const mixed = selected.words
    .map((word, index) => (index % 2 === 0 ? word : word.toUpperCase()))
    .join(".");
  await page.goto(`/${mixed}`);
  await waitForMap(page);
  await expect
    .poll(() => pathname(page), { timeout: 10_000 })
    .toBe(selected.url);
});

test("an invalid code shows a panel error and leaves the map usable", async ({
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

  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  const expected = encodeCellAddress(cellIdFor(point));
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("cell-address")).toHaveText(
    expected.words.join("."),
  );
  expect(pathname(page)).toBe(expected.words.join("."));
});

test("a normal agent receives the app shell for a word URL", async ({
  request,
}) => {
  const response = await request.get(
    `${PRODUCTION}/default.jargon.ninja.patient`,
    {
      headers: {
        "user-agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
      },
    },
  );

  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/html");
  const body = await response.text();
  expect(body).toContain("window.__reactRouterContext");
  expect(body).not.toContain('property="og:title"');
});

test("a dotted path reloads on a production style server", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);

  await page.goto(`${PRODUCTION}/${selected.url}`);
  await waitForMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join("."),
  );

  await page.reload();
  await waitForMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  await expect(page.getByTestId("address-panel")).toContainText(
    selected.words.join("."),
  );
  expect(new URL(page.url()).pathname).toBe(`/${selected.url}`);
});
