import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress, decodeCellAddressWords } from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import {
  expectNoAxeViolations,
  openMap,
  settleAnimations,
} from "./support";

const SAMPLE = "default.jargon.ninja.patient";
const FIRST_RUN_SAMPLE_CENTER = cellCenterFor(
  decodeCellAddressWords(SAMPLE.replace(/\./g, " ")),
);
const FIRST_RUN_ADDRESS = encodeCellAddress(
  cellIdFor({
    lat: FIRST_RUN_SAMPLE_CENTER.lat + 0.001,
    lng: FIRST_RUN_SAMPLE_CENTER.lng + 0.001,
  }),
).words.join(".");
const IDLE_LINE = "Tap the map to get four words for that spot.";
const HOW_IT_WORKS =
  "Tap a spot. Get four words. Send them, and the link opens the exact place. The words work offline. The map needs a connection.";
const STORE_KEY = "address-block:store";

declare global {
  interface Window {
    __wordStarts: number[];
  }
}

const LAYOUT = [
  "map-header",
  "search-slot",
  "address-panel",
  "action-row",
] as const;

function pathname(page: Page): string {
  return new URL(page.url()).pathname.slice(1);
}

async function openFirstRun(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("first-run-cleared") === null) {
      localStorage.clear();
      sessionStorage.setItem("first-run-cleared", "1");
    }
  });
  await openMap(page, { address: FIRST_RUN_ADDRESS });
  await expect(page.getByTestId("first-run")).toBeVisible();
}

async function boxes(
  page: Page,
): Promise<Record<string, { x: number; y: number; width: number; height: number }>> {
  return page.evaluate((ids) => {
    const entries = ids.flatMap((id) => {
      const element = document.querySelector<HTMLElement>(
        `[data-testid="${id}"]`,
      );
      if (!element) return [];
      const rect = element.getBoundingClientRect();
      return [
        [
          id,
          {
            x: Math.round(rect.x * 10) / 10,
            y: Math.round(rect.y * 10) / 10,
            width: Math.round(rect.width * 10) / 10,
            height: Math.round(rect.height * 10) / 10,
          },
        ] as const,
      ];
    });
    return Object.fromEntries(entries);
  }, [...LAYOUT]);
}

test.describe("first run", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("a first visit shows the explanation in the address box", async ({
    page,
  }) => {
    await openFirstRun(page);

    await expect(page.getByTestId("first-run-line")).toHaveText(IDLE_LINE);
    await expect(
      page.getByRole("button", { name: "Try an example" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "How it works" }),
    ).toBeVisible();
  });

  test("the example flies to the sample cell and the words resolve", async ({
    page,
  }) => {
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
    await openFirstRun(page);
    await settleAnimations(page.getByTestId("address-panel"));

    const sample = decodeCellAddressWords(SAMPLE.replace(/\./g, " "));
    const sampleCenter = cellCenterFor(sample);
    const centersBefore = await page.evaluate(
      () => window.__mapStats.centers.length,
    );
    await page.evaluate(() => {
      window.__wordStarts.length = 0;
    });

    await page.getByRole("button", { name: "Try an example" }).click();

    await expect.poll(() => pathname(page)).toBe(SAMPLE);
    await expect(page.getByTestId("cell-address")).toHaveText(SAMPLE);
    await expect(page.getByTestId("first-run")).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => window.__wordStarts.length))
      .toBe(4);
    expect(await page.evaluate(() => window.__wordStarts)).toEqual([
      0, 1, 2, 3,
    ]);
    expect(
      await page
        .getByTestId("address-word")
        .first()
        .evaluate((element) => getComputedStyle(element).animationName),
    ).toBe("address-word-resolve");

    await expect
      .poll(async () => {
        const center = await page.evaluate(() => window.__map.getCenter());
        return Boolean(
          center &&
            Math.abs(center.lat - sampleCenter.lat) < 1e-9 &&
            Math.abs(center.lng - sampleCenter.lng) < 1e-9,
        );
      })
      .toBe(true);
    const centersAfter = await page.evaluate(
      () => window.__mapStats.centers.length,
    );
    expect(centersAfter - centersBefore).toBeGreaterThan(1);
  });

  test("a selection dismisses it and it never returns after reload", async ({
    page,
  }) => {
    await openFirstRun(page);
    const center = await page.evaluate(() => window.__map.getCenter());
    if (!center) throw new Error("no map center");

    await page.evaluate((point) => {
      window.__map.clickAt(point.lat, point.lng);
    }, { lat: center.lat + 0.0002, lng: center.lng + 0.0002 });
    await expect(page.getByTestId("first-run")).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("map-host")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.__gridLog?.grid !== null))
      .toBe(true);
    await expect(page.getByTestId("first-run")).toHaveCount(0);
  });

  test("copy dismisses it and it never returns after reload", async ({
    page,
  }) => {
    await openFirstRun(page);

    await page.getByRole("button", { name: "Copy address" }).click();
    await expect(page.getByTestId("first-run")).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("map-host")).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.__gridLog?.grid !== null))
      .toBe(true);
    await expect(page.getByTestId("first-run")).toHaveCount(0);
  });

  test("how it works opens a keyboard accessible, axe clean sheet", async ({
    page,
  }) => {
    await openFirstRun(page);
    const trigger = page.getByRole("button", { name: "How it works" });
    await trigger.focus();
    await page.keyboard.press("Enter");

    const sheet = page.getByTestId("how-it-works");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("How it works");
    await expect(sheet).toContainText(HOW_IT_WORKS);
    const visibleWords = (await sheet.innerText()).trim().split(/\s+/);
    expect(visibleWords.length).toBeLessThan(60);
    await settleAnimations(sheet);
    await expectNoAxeViolations(page);

    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press(" ");
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });

  test("showing and dismissing the story moves no other control", async ({
    page,
  }) => {
    await openFirstRun(page);
    const [before, storyBox, controlsBox] = await Promise.all([
      boxes(page),
      page.getByTestId("first-run").boundingBox(),
      page.getByTestId("map-controls").boundingBox(),
    ]);
    if (!storyBox || !controlsBox) throw new Error("missing first run box");

    const overlaps =
      controlsBox.x < storyBox.x + storyBox.width &&
      controlsBox.x + controlsBox.width > storyBox.x &&
      controlsBox.y < storyBox.y + storyBox.height &&
      controlsBox.y + controlsBox.height > storyBox.y;
    expect(overlaps).toBe(false);

    const center = await page.evaluate(() => window.__map.getCenter());
    if (!center) throw new Error("no map center");

    await page.evaluate((point) => {
      window.__map.clickAt(point.lat, point.lng);
    }, center);
    await expect(page.getByTestId("first-run")).toHaveCount(0);
    const after = await boxes(page);

    expect(after).toEqual(before);
  });

  test("an existing store keeps the story away", async ({ page }) => {
    await page.addInitScript((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 4,
          state: {
            settings: { theme: "dark" },
            selectedCell: "333854:274662",
            camera: null,
            saved: [],
          },
        }),
      );
    }, STORE_KEY);
    await openMap(page);

    await expect(page.getByTestId("first-run")).toHaveCount(0);
  });
});
