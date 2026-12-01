import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { stubGoogleMaps, stubPosition } from "./support";

const HOST_ORIGIN = "http://127.0.0.1:5274";

declare global {
  interface Window {
    __embedMessages?: Array<{ address: string; cell: string }>;
  }
}

async function openFixture(page: Page) {
  await stubGoogleMaps(page);
  await stubPosition(page, null);
  await page.goto(`${HOST_ORIGIN}/embed-host.html`);
  const picker = pickerFrame(page);
  await expect(picker.getByTestId("map-host")).toBeVisible({
    timeout: 15_000,
  });
  await expect
    .poll(() =>
      picker
        .locator("body")
        .evaluate(() => typeof window.__map?.getCenter === "function"),
    )
    .toBe(true);
  return page.locator("#address");
}

function pickerFrame(page: Page) {
  return page.frameLocator("iframe[data-address-block-embed]");
}

test("the widget returns the chosen address to the host page", async ({
  page,
}) => {
  const address = await openFixture(page);
  const picker = pickerFrame(page);

  await expect(picker.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() =>
      picker
        .locator("body")
        .evaluate(() => typeof window.__map?.getCenter === "function"),
    )
    .toBe(true);

  const cell = cellIdFor({ lat: 6.6, lng: 3.5 });
  const point = cellCenterFor(cell);
  const words = encodeCellAddress(cell).words.join(".");
  await picker.locator("body").evaluate((_element, center) => {
    window.__map.clickAt(center.lat, center.lng);
  }, point);

  await expect(address).toHaveValue(words);
  await expect
    .poll(() =>
      page.evaluate(() => window.__embedMessages?.at(-1)?.address ?? null),
    )
    .toBe(words);
});

test("messages from other origins are ignored", async ({ page }) => {
  const address = await openFixture(page);
  const before = await page.evaluate(
    () => window.__embedMessages?.length ?? 0,
  );
  const initial = await address.inputValue();

  await page.evaluate(() => {
    window.postMessage(
      {
        type: "address-block:selected",
        address: "fake.fake.fake.fake",
        cell: "0:0",
      },
      "*",
    );
    const foreign = document.createElement("iframe");
    foreign.setAttribute("sandbox", "allow-scripts");
    foreign.srcdoc =
      '<script>parent.postMessage({ type: "address-block:selected", address: "fake.fake.fake.fake", cell: "0:0" }, "*")</script>';
    document.body.append(foreign);
  });
  await page.waitForTimeout(300);

  expect(await address.inputValue()).toBe(initial);
  expect(
    await page.evaluate(() => window.__embedMessages?.length ?? 0),
  ).toBe(before);
});
