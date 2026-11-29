import { expect, test, type Page } from "@playwright/test";
import { openMap } from "./support";

declare global {
  interface Window {
    __panLatency: number[];
    __longTasks: number[];
    __stopPanMonitor?: () => void;
  }
}

async function selectCentre(page: Page): Promise<void> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
}

test("panning with the address box open stays responsive", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openMap(page);
  await selectCentre(page);
  await expect(page.getByTestId("cell-address")).toBeVisible();

  await page.evaluate(() => {
    window.__panLatency = [];
    window.__longTasks = [];
    const host = document.querySelector('[data-testid="map-host"]');
    if (!host) throw new Error("missing map host");
    host.addEventListener(
      "pointermove",
      () => {
        const start = performance.now();
        requestAnimationFrame(() => {
          window.__panLatency.push(performance.now() - start);
        });
      },
      { capture: true, passive: true },
    );
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__longTasks.push(entry.duration);
      }
    });
    observer.observe({ entryTypes: ["longtask"] });
    window.__stopPanMonitor = () => observer.disconnect();
  });

  const box = await page.getByTestId("map-host").boundingBox();
  if (!box) throw new Error("map host has no box");
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height * 0.55;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.evaluate(() => window.__map.dragStart());
  for (let step = 1; step <= 60; step += 1) {
    await page.mouse.move(
      startX + step * 2,
      startY + Math.sin(step / 5) * 24,
    );
  }
  await page.mouse.up();
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__stopPanMonitor?.());

  const metrics = await page.evaluate(() => {
    const sorted = [...window.__panLatency].sort((first, second) => first - second);
    return {
      samples: sorted.length,
      p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
      max: sorted.at(-1) ?? 0,
      longTasks: window.__longTasks,
      addressOpen:
        document.querySelector('[data-testid="cell-address"]') !== null,
    };
  });

  expect(metrics.addressOpen).toBe(true);
  expect(metrics.samples).toBeGreaterThan(20);
  expect(metrics.p95, "95th percentile input to frame").toBeLessThan(50);
  expect(metrics.max, "worst input to frame").toBeLessThan(120);
  expect(
    metrics.longTasks.filter((duration) => duration > 120),
    "long tasks while panning",
  ).toEqual([]);
});
