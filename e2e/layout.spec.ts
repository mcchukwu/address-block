import { expect, test, type Page } from "@playwright/test";
import { brand } from "../app/brand";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import {
  expectContentEdgesOnGrid,
  expectNoPageScroll,
  expectNoAxeViolations,
  expectTouchTargets,
  openMap,
} from "./support";

declare global {
  interface Window {
    __wordStarts: number[];
  }
}

async function selectCentre(page: Page): Promise<{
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
  return { words: address.words };
}

function boxOf(locator: ReturnType<Page["locator"]>) {
  return locator.boundingBox();
}

test.describe("layout", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("desktop groups the search slot above the box at the top left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMap(page);

    const topBar = page.getByTestId("top-bar");
    const search = page.getByTestId("search-slot");
    const box = page.getByTestId("address-panel");
    const actions = page.getByTestId("action-row");

    await expect(topBar).toBeVisible();
    await expect(topBar).toContainText(brand.name);
    await expect(page.getByRole("button", { name: "Settings" })).toBeVisible();
    await expect(search).toBeVisible();
    await expect(box).toBeVisible();
    await expect(actions).toBeAttached();
    await expect(actions).toBeEmpty();

    const [bar, slot, address] = await Promise.all([
      boxOf(topBar),
      boxOf(search),
      boxOf(box),
    ]);
    if (!bar || !slot || !address) {
      throw new Error("missing layout box");
    }

    expect(slot.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(slot.x).toBeLessThan(720);
    expect(Math.abs(slot.x - address.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(slot.x + slot.width - (address.x + address.width))).toBeLessThanOrEqual(1);
    expect(slot.y + slot.height).toBeLessThanOrEqual(address.y);
    await expectNoAxeViolations(page);
    await expectTouchTargets(page);
  });

  test("mobile puts the search under the top bar and the box at the bottom", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openMap(page);

    const topBar = page.getByTestId("top-bar");
    const search = page.getByTestId("search-slot");
    const box = page.getByTestId("address-panel");
    const dock = page.getByTestId("address-dock");

    const [bar, slot, address] = await Promise.all([
      boxOf(topBar),
      boxOf(search),
      boxOf(box),
    ]);
    if (!bar || !slot || !address) throw new Error("missing layout box");

    expect(slot.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(slot.y - (bar.y + bar.height)).toBeLessThanOrEqual(16);
    expect(
      Math.abs(slot.x + slot.width / 2 - 195),
    ).toBeLessThanOrEqual(4);
    expect(address.y).toBeGreaterThan(422);
    expect(address.y + address.height).toBeLessThanOrEqual(844 - 48);
    expect(await dock.evaluate((element) => element.tagName)).toBe("NAV");
    await expect(page.getByTestId("action-row")).toBeEmpty();
  });

  test("the box holds the four words and a single copy control", async ({
    page,
  }) => {
    await openMap(page);
    const selected = await selectCentre(page);

    const box = page.getByTestId("address-panel");
    await expect(page.getByTestId("cell-address")).toHaveText(
      selected.words.join("."),
    );
    await expect(
      box.getByRole("button", { name: "Copy address" }),
    ).toBeVisible();
    await expect(box.getByRole("button")).toHaveCount(1);
    await expect(page.getByTestId("short-code")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Copy short code" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copy link" })).toHaveCount(
      0,
    );
    await expect(page.getByTestId("action-row")).not.toBeEmpty();
    await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
    await expect(page.getByRole("button", { name: "More actions" })).toBeVisible();
  });

  test("copy morphs the icon to a check and back with an announcement", async ({
    page,
  }) => {
    await openMap(page);
    const selected = await selectCentre(page);

    await page.getByRole("button", { name: "Copy address" }).click();
    await expect(page.getByTestId("copy-check")).toBeVisible();
    await expect(page.getByTestId("copy-glyph")).toHaveCount(0);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      selected.words.join("."),
    );
    await expect(
      page.getByRole("status").filter({ hasText: "Address copied." }),
    ).toBeVisible();

    await page.waitForTimeout(1650);
    await expect(page.getByTestId("copy-glyph")).toBeVisible();
    await expect(page.getByTestId("copy-check")).toHaveCount(0);
  });

  test("a clipboard failure shows a selectable address field", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("denied")) },
      });
    });
    await openMap(page);
    const selected = await selectCentre(page);

    await page.getByRole("button", { name: "Copy address" }).click();
    const field = page.locator("#copy-fallback");
    await expect(field).toBeVisible();
    await expect(field).toHaveValue(selected.words.join("."));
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
    await expect(
      page.getByText("Copy the address from the field."),
    ).toBeVisible();
  });

  test("the four words resolve in order in under 400 ms", async ({ page }) => {
    await page.addInitScript(() => {
      window.__wordStarts = [];
      document.addEventListener(
        "animationstart",
        (event) => {
          const target = event.target;
          if (
            target instanceof HTMLElement &&
            target.dataset.wordIndex !== undefined
          ) {
            window.__wordStarts.push(Number(target.dataset.wordIndex));
          }
        },
        true,
      );
    });
    await openMap(page);
    await selectCentre(page);

    await expect
      .poll(() => page.evaluate(() => window.__wordStarts.length))
      .toBe(4);
    expect(await page.evaluate(() => window.__wordStarts)).toEqual([
      0, 1, 2, 3,
    ]);

    const timing = await page
      .getByTestId("address-word")
      .evaluateAll((words) =>
        words.map((word) => {
          const style = getComputedStyle(word);
          return {
            delay: Number.parseFloat(style.animationDelay) * 1000,
            duration: Number.parseFloat(style.animationDuration) * 1000,
          };
        }),
      );
    for (let index = 1; index < timing.length; index += 1) {
      expect(timing[index].delay).toBeGreaterThan(timing[index - 1].delay);
    }
    const total = Math.max(...timing.map((word) => word.delay + word.duration));
    expect(total).toBeLessThanOrEqual(400);
  });

  test("there is no page scroll at 320, 390 or 1440 px", async ({ page }) => {
    await openMap(page);
    await selectCentre(page);
    for (const [width, height] of [
      [320, 900],
      [390, 844],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await expectNoPageScroll(page);
    }
  });

  test("attribution stays clear at 320, 390 and 1440 px", async ({ page }) => {
    await openMap(page);
    await selectCentre(page);
    for (const [width, height] of [
      [320, 900],
      [390, 844],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      const gap = await page.evaluate(() => {
        const map = document
          .querySelector<HTMLElement>('[data-testid="map-host"]')
          ?.getBoundingClientRect();
        const box = document
          .querySelector<HTMLElement>('[data-testid="address-panel"]')
          ?.getBoundingClientRect();
        return map && box ? map.bottom - box.bottom : -1;
      });
      expect(gap, `${width} px attribution gap`).toBeGreaterThanOrEqual(48);
    }
  });

  test("content edges stay on the 4 px grid", async ({ page }) => {
    for (const [width, height] of [
      [320, 900],
      [390, 844],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await openMap(page);
      await expectContentEdgesOnGrid(
        page,
        '[data-testid="search-slot"], [data-testid="address-panel"], [data-testid="action-row"]',
      );
    }
  });

  test("the empty box shows a one line hint", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript(() => localStorage.clear());
    await openMap(page);

    const hint = page.getByTestId("address-hint");
    await expect(hint).toHaveText("Select a cell on the map.");
    const lineHeight = await hint.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        height: element.getBoundingClientRect().height,
        line: Number.parseFloat(style.lineHeight),
      };
    });
    expect(lineHeight.height).toBeLessThanOrEqual(lineHeight.line + 1);
    await expect(
      page.getByRole("button", { name: "Copy address" }),
    ).toHaveCount(0);
  });
});
