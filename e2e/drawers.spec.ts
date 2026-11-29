import { expect, test } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { openMap, settleAnimations } from "./support";

const STORE_KEY = "address-block:store";

test("a long saved drawer fills the screen and scrolls inside", async ({
  page,
}) => {
  const saved = Array.from({ length: 30 }, (_, index) => {
    const cell = cellIdFor({ lat: 6.5 + index * 0.0005, lng: 3.3 });
    return { cell, name: encodeCellAddress(cell).words.join(".") };
  });
  await page.addInitScript(
    ({ key, items }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 4,
          state: {
            settings: { theme: "system" },
            selectedCell: null,
            camera: null,
            saved: items,
          },
        }),
      );
    },
    { key: STORE_KEY, items: saved },
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await openMap(page);
  await page.getByTestId("nav-trigger").click();
  await page.getByTestId("saved-trigger").click();

  const panel = page.getByTestId("saved-panel");
  await expect(panel).toBeVisible();
  await settleAnimations(panel);
  const box = await panel.boundingBox();
  if (!box) throw new Error("saved drawer has no box");
  expect(box.y).toBeGreaterThanOrEqual(63);
  expect(box.y + box.height).toBeCloseTo(844, 0);

  const scroller = page.getByTestId("saved-scroll");
  const metrics = await scroller.evaluate((element) => ({
    scroll: element.scrollHeight - element.clientHeight,
    overflow: getComputedStyle(element).overflowY,
  }));
  expect(metrics.overflow).toBe("auto");
  expect(metrics.scroll).toBeGreaterThan(100);
  await expect(panel.locator("footer")).toBeVisible();
  await scroller.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(
    0,
  );
});

test("a content drawer stays at its content height and drags closed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openMap(page);
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  await page.getByTestId("saved-trigger").click();

  const panel = page.getByTestId("saved-panel");
  await expect(panel).toBeVisible();
  await settleAnimations(panel);
  const before = await panel.boundingBox();
  if (!before) throw new Error("saved drawer has no box");

  const handle = panel.locator('[data-slot="drawer-handle"]');
  const handleBox = await handle.boundingBox();
  if (!handleBox) throw new Error("saved drawer handle has no box");
  const x = handleBox.x + handleBox.width / 2;
  const y = handleBox.y + handleBox.height / 2;

  async function dragTo(targetY: number): Promise<void> {
    await page.mouse.move(x, y);
    await page.mouse.down();
    const steps = Math.max(4, Math.round(Math.abs(targetY - y) / 20));
    for (let step = 1; step <= steps; step += 1) {
      await page.mouse.move(x, y + ((targetY - y) * step) / steps);
    }
    await page.mouse.up();
  }

  await dragTo(y - 240);
  await page.waitForTimeout(500);
  const afterPull = await panel.boundingBox();
  if (!afterPull) throw new Error("saved drawer disappeared while pulled");
  expect(afterPull.height).toBeCloseTo(before.height, 0);
  expect(afterPull.y).toBeCloseTo(before.y, 0);

  await dragTo(y + 500);
  await expect(panel).toBeHidden();
});
