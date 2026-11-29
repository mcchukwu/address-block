import { expect, test, type Page } from "@playwright/test";
import { brand } from "../app/brand";
import {
  encodeCellAddress,
  formatBase32,
} from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

declare global {
  interface Window {
    __shared?: ShareData;
  }
}

interface SelectedCell {
  cell: string;
  words: string;
  url: string;
}

async function selectCentre(page: Page): Promise<SelectedCell> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  const cell = cellIdFor(point);
  const address = encodeCellAddress(cell);
  const words = address.words.join(".");
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  return {
    cell,
    words,
    url: `https://${brand.domain}/${words}`,
  };
}

test.describe("share and more", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("the share menu encodes every destination when native share is unavailable", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
    });
    await openMap(page);
    const selected = await selectCentre(page);

    await page.getByRole("button", { name: "Share" }).click();
    const sheet = page.getByTestId("action-sheet");
    await expect(sheet).toBeVisible();

    const links = sheet.locator('a[target="_blank"]');
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      const rel = await link.getAttribute("rel");
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }

    const message = `${selected.words} ${selected.url}`;
    const text = encodeURIComponent(selected.words);
    const url = encodeURIComponent(selected.url);
    await expect(
      sheet.getByRole("link", { name: "WhatsApp" }),
    ).toHaveAttribute(
      "href",
      `https://wa.me/?text=${encodeURIComponent(message)}`,
    );
    await expect(
      sheet.getByRole("link", { name: "Telegram" }),
    ).toHaveAttribute("href", `https://t.me/share/url?url=${url}&text=${text}`);
    await expect(sheet.getByRole("link", { name: "X" })).toHaveAttribute(
      "href",
      `https://x.com/intent/tweet?url=${url}&text=${text}`,
    );
    await expect(sheet.getByRole("link", { name: "Email" })).toHaveAttribute(
      "href",
      `mailto:?subject=${text}&body=${encodeURIComponent(message)}`,
    );
    await expect(sheet.getByRole("link", { name: "SMS" })).toHaveAttribute(
      "href",
      `sms:?body=${encodeURIComponent(message)}`,
    );

    await sheet.getByRole("button", { name: "Copy link" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      selected.url,
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Link copied." }),
    ).toBeVisible();
  });

  test("native share receives the canonical URL and words", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: (data: ShareData) => {
          window.__shared = data;
          return Promise.resolve();
        },
      });
    });
    await openMap(page);
    const selected = await selectCentre(page);

    await page.getByRole("button", { name: "Share" }).click();
    await expect
      .poll(() => page.evaluate(() => window.__shared?.url))
      .toBe(selected.url);
    expect(await page.evaluate(() => window.__shared?.text)).toBe(
      selected.words,
    );
    await expect(page.getByTestId("action-sheet")).toHaveCount(0);
  });

  test("the more menu copies the link, coordinates and short code", async ({
    page,
  }) => {
    await openMap(page);
    const selected = await selectCentre(page);
    const more = page.getByRole("button", { name: "More actions" });
    await expect(more).toBeVisible();

    await more.click();
    await page.getByTestId("action-sheet").getByRole("button", { name: "Copy link" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      selected.url,
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Link copied." }),
    ).toBeVisible();
    await expect(more).toBeFocused();

    await more.click();
    await page.getByTestId("action-sheet").getByRole("button", { name: "Copy coordinates" }).click();
    const centre = cellCenterFor(selected.cell);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `${centre.lat.toFixed(6)}, ${centre.lng.toFixed(6)}`,
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Coordinates copied." }),
    ).toBeVisible();

    await more.click();
    await page.getByTestId("action-sheet").getByRole("button", { name: "Copy short code" }).click();
    const address = encodeCellAddress(selected.cell);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      formatBase32(address.base32),
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Short code copied." }),
    ).toBeVisible();
  });

  test("the QR dialog encodes the canonical URL", async ({ page }) => {
    await openMap(page);
    const selected = await selectCentre(page);
    const more = page.getByRole("button", { name: "More actions" });

    await more.click();
    await page.getByTestId("action-sheet").getByRole("button", { name: "QR code" }).click();
    const dialog = page.getByRole("dialog", { name: "QR code" });
    await expect(dialog).toBeVisible();
    const qr = dialog.getByTestId("qr-code");
    await expect(qr).toHaveAttribute("data-value", selected.url);
    await expect(qr.locator("svg")).toBeVisible();
    await expect(qr.locator("svg title")).toHaveText(
      `QR code for ${selected.url}`,
    );
    await expect(dialog).toContainText(selected.words);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(more).toBeFocused();
  });
});
