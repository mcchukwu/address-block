import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress, formatBase32 } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

async function selectCentre(page: Page): Promise<{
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
    code: formatBase32(address.base32),
    url: address.words.join("."),
    words: address.words,
  };
}

test.describe("address panel", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("copies words, short code and link", async ({ page }) => {
    await openMap(page);
    const selected = await selectCentre(page);
    const panel = page.getByTestId("address-panel");
    await expect(page.getByTestId("cell-address")).toHaveText(
      selected.words.join(" "),
    );
    await expect(page.getByTestId("short-code")).toHaveText(selected.code);

    await page.getByRole("button", { name: "Copy address" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      selected.words.join(" "),
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Cell address copied." }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Copy short code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      selected.code,
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Short code copied." }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Copy link" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      `${new URL(page.url()).origin}/${selected.url}`,
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Location link copied." }),
    ).toBeVisible();
    await expect(panel).toContainText(selected.code);
  });
});

test("a clipboard failure shows a selected fallback field", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error("denied")) },
    });
  });
  await openMap(page);
  const selected = await selectCentre(page);
  await page.getByRole("button", { name: "Copy link" }).click();
  const field = page.locator("#copy-fallback");
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(
    `${new URL(page.url()).origin}/${selected.url}`,
  );
  await expect(field).toBeFocused();
  expect(
    await field.evaluate((element) => {
      const input = element as HTMLInputElement;
      return (
        input.selectionStart === 0 &&
        input.selectionEnd === input.value.length
      );
    }),
  ).toBe(true);
  await expect(page.getByText("Copy the link from the field.")).toBeVisible();
});
