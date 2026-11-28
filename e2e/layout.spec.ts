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

  test("desktop floats the header and aligns search with the address row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openMap(page);

    const header = page.getByTestId("map-header");
    const search = page.getByTestId("search-slot");
    const box = page.getByTestId("address-panel");
    const dock = page.getByTestId("address-dock");
    const actions = page.getByTestId("action-row");
    const mapRegion = page.getByTestId("map-region");

    await expect(header).toBeVisible();
    await expect(header).toContainText(brand.name);
    await expect(page.getByTestId("nav-trigger")).toBeVisible();
    await expect(search).toBeVisible();
    await expect(box).toBeVisible();
    await expect(actions).toBeAttached();
    await expect(actions).toBeEmpty();

    const [bar, slot, dockBox, address, mapBox] = await Promise.all([
      boxOf(header),
      boxOf(search),
      boxOf(dock),
      boxOf(box),
      boxOf(mapRegion),
    ]);
    if (!bar || !slot || !dockBox || !address || !mapBox) {
      throw new Error("missing layout box");
    }

    expect(bar.y).toBe(16);
    expect(slot.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(Math.abs(slot.y - dockBox.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(slot.width - dockBox.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(slot.x + slot.width / 2 - 720)).toBeLessThanOrEqual(1);
    expect(dockBox.x).toBe(16);
    expect(address.x).toBeLessThan(64);
    expect(address.y).toBeGreaterThanOrEqual(mapBox.y);
    expect(address.y + address.height).toBeLessThanOrEqual(mapBox.y + mapBox.height);
    expect(slot.y).toBeGreaterThanOrEqual(mapBox.y);

    await page.getByTestId("nav-trigger").click();
    const navigation = page.getByTestId("navigation");
    await expect(navigation).toBeVisible();
    await expect(navigation).toHaveAttribute("data-slot", "dialog-content");
    const navigationBox = await boxOf(navigation);
    expect(navigationBox?.width).toBeLessThanOrEqual(1440);
    await expect
      .poll(async () => Math.round((await boxOf(navigation))?.width ?? 0))
      .toBe(1440);
    await expect
      .poll(async () => Math.round((await boxOf(navigation))?.height ?? 0))
      .toBe(900);
    await expect(page.getByTestId("saved-trigger")).toBeVisible();
    await expect(page.getByTestId("settings-trigger")).toBeVisible();
    await expect(page.getByRole("link", { name: "Map" })).toBeVisible();
    await expect(page.getByTestId("saved-count")).toHaveCount(0);
    const [triggerBox, closeBox] = await Promise.all([
      boxOf(page.getByTestId("nav-trigger")),
      boxOf(page.getByTestId("nav-close")),
    ]);
    if (!triggerBox || !closeBox) throw new Error("missing menu button box");
    expect(closeBox.x).toBe(triggerBox.x);
    expect(closeBox.y).toBe(triggerBox.y);
    expect(closeBox.width).toBe(triggerBox.width);
    expect(closeBox.height).toBe(triggerBox.height);
    await expect(
      page.locator('[data-testid="nav-close"] .menu-glyph'),
    ).toHaveAttribute("data-state", "close");
    await expect(
      page.locator('[data-testid="nav-close"] .menu-line'),
    ).toHaveCount(2);
    expect(
      await page
        .locator('[data-testid="nav-close"] .menu-line-top')
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe("menu-line-top-close");
    await expectNoAxeViolations(page);
    await page.getByTestId("nav-close").click();
    await expect(navigation).toBeHidden();
    await expect(
      page.locator('[data-testid="nav-trigger"] .menu-line'),
    ).toHaveCount(2);
    await expect(page.getByTestId("nav-trigger")).toBeFocused();

    await expectNoAxeViolations(page);
    await expectTouchTargets(page);
  });

  test("mobile floats the header and search while the address is a bottom drawer", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openMap(page);

    const header = page.getByTestId("map-header");
    const search = page.getByTestId("search-slot");
    const box = page.getByTestId("address-panel");
    const dock = page.getByTestId("address-dock");
    const mapRegion = page.getByTestId("map-region");

    const [bar, slot, dockBox, address, mapBox] = await Promise.all([
      boxOf(header),
      boxOf(search),
      boxOf(dock),
      boxOf(box),
      boxOf(mapRegion),
    ]);
    if (!bar || !slot || !dockBox || !address || !mapBox) {
      throw new Error("missing layout box");
    }

    expect(bar.y).toBe(16);
    expect(slot.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(slot.y - (bar.y + bar.height)).toBeLessThanOrEqual(16);
    expect(slot.x).toBe(16);
    expect(slot.width).toBe(356);
    expect(Math.abs(slot.x + slot.width / 2 - 194)).toBeLessThanOrEqual(1);
    expect(mapBox.y).toBe(0);
    expect(mapBox.height).toBe(844);
    expect(dockBox.x).toBe(0);
    expect(dockBox.width).toBe(390);
    expect(dockBox.y).toBeGreaterThan(500);
    expect(dockBox.y).toBeLessThan(mapBox.y + mapBox.height);
    expect(Math.abs(dockBox.y + dockBox.height - 844)).toBeLessThanOrEqual(1);
    const shape = await dock.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        top: Number.parseFloat(style.borderTopLeftRadius),
        bottom: Number.parseFloat(style.borderBottomLeftRadius),
      };
    });
    expect(shape.top).toBeGreaterThanOrEqual(12);
    expect(shape.bottom).toBe(0);
    expect(address.x).toBe(16);
    expect(address.width).toBe(356);
    expect(address.y).toBeGreaterThanOrEqual(dockBox.y);
    expect(address.y + address.height).toBeLessThanOrEqual(844 - 16);
    expect(await dock.evaluate((element) => element.tagName)).toBe("NAV");
    await expect(page.getByTestId("action-row")).toBeEmpty();

    await page.getByTestId("nav-trigger").click();
    const navigation = page.getByTestId("navigation");
    await expect(navigation).toHaveAttribute("data-slot", "dialog-content");
    const navigationBox = await boxOf(navigation);
    expect(navigationBox?.width).toBeLessThanOrEqual(390);
    await expect
      .poll(async () => Math.round((await boxOf(navigation))?.width ?? 0))
      .toBe(390);
    await expect
      .poll(async () => Math.round((await boxOf(navigation))?.height ?? 0))
      .toBe(844);
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();
  });

  test("mobile navigation is a compact menu that scrolls inside the screen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 400 });
    await openMap(page);
    await page.getByTestId("nav-trigger").click();

    const navigation = page.getByTestId("navigation");
    await expect(navigation).toBeVisible();
    const list = page.getByTestId("nav-list");
    const content = page.getByTestId("nav-content");
    await expect(list).toBeVisible();

    const items = [
      { testId: "nav-map", label: "Map" },
      { testId: "saved-trigger", label: "Saved places" },
      { testId: "settings-trigger", label: "Settings" },
    ] as const;
    for (const { testId, label } of items) {
      const item = page.getByTestId(testId);
      await expect(item).toBeVisible();
      await expect(item).toContainText(label);
      const box = await item.boundingBox();
      expect(box?.height).toBeLessThanOrEqual(68);
      const labelLines = await item
        .getByText(label, { exact: true })
        .evaluate((element) => element.getClientRects().length);
      expect(labelLines, label).toBe(1);
      await expect(item.locator("svg").first()).toBeVisible();
    }

    for (const detail of [
      "Return to the map.",
      "Cells kept on this device.",
      "Map, grid and motion.",
    ]) {
      await expect(list.getByText(detail)).toBeHidden();
    }
    for (const number of ["01", "02", "03"]) {
      await expect(list.getByText(number, { exact: true })).toBeHidden();
    }
    expect(
      await list.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).borderTopWidth),
      ),
    ).toBe(0);

    const overflow = await content.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    );
    expect(overflow).toBeGreaterThan(0);
    await content.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    expect(await content.evaluate((element) => element.scrollTop)).toBeGreaterThan(
      0,
    );
    await expectNoPageScroll(page);
  });

  test("the four actions fill one row without overflow at 320 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await openMap(page);
    await selectCentre(page);

    const row = page.getByTestId("action-row");
    const buttons = row.getByRole("button");
    await expect(buttons).toHaveCount(4);
    const boxes = await buttons.evaluateAll((items) =>
      items.map((item) => {
        const rect = item.getBoundingClientRect();
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          right: rect.right,
        };
      }),
    );
    const rowBox = await row.boundingBox();
    if (!rowBox) throw new Error("action row has no box");
    for (const box of boxes) {
      expect(Math.abs(box.y - boxes[0].y)).toBeLessThanOrEqual(1);
      expect(box.x).toBeGreaterThanOrEqual(rowBox.x - 1);
      expect(box.right).toBeLessThanOrEqual(rowBox.x + rowBox.width + 1);
    }
    expect(boxes[0].width).toBeCloseTo((rowBox.width - 24) / 4, 0);
    await expectNoPageScroll(page);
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
    await expect(
      page.getByTestId("action-row").getByRole("button"),
    ).toHaveCount(4);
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

  test("the address floats over the map and controls stay clear", async ({
    page,
  }) => {
    await openMap(page);
    await selectCentre(page);
    for (const [width, height, mobile] of [
      [320, 900, true],
      [390, 844, true],
      [1440, 900, false],
    ] as const) {
      await page.setViewportSize({ width, height });
      const layout = await page.evaluate(() => {
        const rect = (id: string) =>
          document
            .querySelector<HTMLElement>(`[data-testid="${id}"]`)
            ?.getBoundingClientRect() ?? null;
        const map = rect("map-host");
        const dock = rect("address-dock");
        const controls = rect("map-controls");
        if (!map || !dock || !controls) return null;
        return {
          map: { top: map.top, bottom: map.bottom },
          dock: {
            left: dock.left,
            right: dock.right,
            top: dock.top,
            bottom: dock.bottom,
          },
          controls: {
            left: controls.left,
            top: controls.top,
            bottom: controls.bottom,
            right: controls.right,
          },
        };
      });
      if (!layout) throw new Error("missing layout box");
      expect(layout.controls.top, `${width} controls top`).toBeGreaterThanOrEqual(
        layout.map.top,
      );
      expect(
        layout.controls.bottom,
        `${width} controls bottom`,
      ).toBeLessThanOrEqual(layout.map.bottom);
      expect(layout.controls.right, `${width} controls right`).toBeLessThanOrEqual(
        width,
      );
      if (mobile) {
        expect(layout.dock.top, `${width} dock overlays map`).toBeLessThan(
          layout.map.bottom,
        );
        expect(layout.dock.bottom, `${width} dock flush`).toBeCloseTo(
          height,
          0,
        );
        expect(
          layout.controls.bottom,
          `${width} controls above dock`,
        ).toBeLessThanOrEqual(layout.dock.top);
      } else {
        const overlaps =
          layout.controls.left < layout.dock.right &&
          layout.controls.right > layout.dock.left &&
          layout.controls.top < layout.dock.bottom &&
          layout.controls.bottom > layout.dock.top;
        expect(overlaps, `${width} controls clear the address`).toBe(false);
      }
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
