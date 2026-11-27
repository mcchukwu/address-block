import { expect, test, type Page } from "@playwright/test";
import { defaultPersistedState } from "../app/store-schema";
import {
  expectNoAxeViolationsIn,
  stubGoogleMaps,
} from "./support";

const STORE_KEY = "address-block:store";
const ROADMAP_GRID = "rgba(15, 23, 42, 0.16)";
const SATELLITE_GRID = "rgba(255, 255, 255, 0.30)";

async function openSettingsMap(page: Page): Promise<void> {
  await stubGoogleMaps(page);
  await page.goto("/");
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__map?.mounts().length ?? 0))
    .toBeGreaterThan(0);
}

async function openPanel(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByTestId("settings-panel")).toBeVisible();
}

async function chooseSetting(
  page: Page,
  control: string,
  option: string,
): Promise<void> {
  await page.getByRole("combobox", { name: control, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

function mapOptions(page: Page) {
  return page.evaluate(() => window.__map.getOptions());
}

test("the settings surface is a dialog on wide screens and a bottom drawer on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSettingsMap(page);
  await openPanel(page);

  const panel = page.getByTestId("settings-panel");
  await expect(panel).toHaveAttribute("data-slot", "dialog-content");
  await expect(page.locator('[data-slot="drawer-content"]')).toHaveCount(0);
  await expectNoAxeViolationsIn(page, '[data-testid="settings-panel"]');
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 844 });
  await openPanel(page);
  await expect(panel).toHaveAttribute("data-slot", "drawer-content");
  await expect(page.locator('[data-slot="dialog-content"]')).toHaveCount(0);
  const box = await panel.boundingBox();
  if (!box) throw new Error("settings drawer has no box");
  expect(box.y).toBeGreaterThan(200);
  await expect
    .poll(async () => {
      const current = await panel.boundingBox();
      return current ? Math.abs(current.y + current.height - 844) : 999;
    })
    .toBeLessThanOrEqual(1);
  await expectNoAxeViolationsIn(page, '[data-testid="settings-panel"]');
});

test("the settings surface keeps focus inside and returns it on close", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSettingsMap(page);
  const trigger = page.getByRole("button", { name: "Settings" });
  await trigger.focus();
  await page.keyboard.press("Enter");

  const panel = page.getByTestId("settings-panel");
  await expect(panel).toBeVisible();
  for (let step = 0; step < 25; step += 1) {
    await page.keyboard.press("Tab");
    expect(
      await panel.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("theme applies at once and survives reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openSettingsMap(page);
  const html = page.locator("html");
  await expect(html).toHaveClass(/\bdark\b/);

  await openPanel(page);
  await chooseSetting(page, "Theme", "Light");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page.reload();
  await openSettingsMap(page);
  await expect(html).not.toHaveClass(/\bdark\b/);

  await openPanel(page);
  await chooseSetting(page, "Theme", "Dark");
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await openSettingsMap(page);
  await expect(html).toHaveClass(/\bdark\b/);

  await openPanel(page);
  await chooseSetting(page, "Theme", "System");
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await openSettingsMap(page);
  await expect(html).toHaveClass(/\bdark\b/);
});

test("accent applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  const accent = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim(),
    );
  const green = await accent();

  await openPanel(page);
  await chooseSetting(page, "Accent", "Blue");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.accent),
    )
    .toBe("blue");
  const blue = await accent();
  expect(blue).not.toBe(green);

  await page.reload();
  await openSettingsMap(page);
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBe("blue");
  expect(await accent()).toBe(blue);
});

test("map type applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(ROADMAP_GRID);

  await openPanel(page);
  await chooseSetting(page, "Map type", "Satellite");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(SATELLITE_GRID);
  expect(await page.evaluate(() => window.__map.getMapTypeId())).toBe(
    "satellite",
  );

  await page.reload();
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(SATELLITE_GRID);
});

test("grid visibility applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);

  await openPanel(page);
  await page.getByRole("switch", { name: "Show grid" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(false);

  await page.reload();
  await openSettingsMap(page);
  expect(await page.evaluate(() => window.__gridLog.visible)).toBe(false);

  await openPanel(page);
  await page.getByRole("switch", { name: "Show grid" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
});

test("grid strength applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeOpacity))
    .toBe(1);

  await openPanel(page);
  const slider = page.getByRole("slider", { name: "Grid strength" });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(slider).toHaveAttribute("aria-valuenow", "40");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeOpacity))
    .toBe(0.4);

  await page.reload();
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeOpacity))
    .toBe(0.4);
  await openPanel(page);
  await expect(slider).toHaveAttribute("aria-valuenow", "40");
});

test("map controls follow their visibility and side settings", async ({
  page,
}) => {
  await openSettingsMap(page);
  expect((await mapOptions(page)).zoomControl).toBe(true);
  expect((await mapOptions(page)).mapTypeControl).toBe(true);

  await openPanel(page);
  await page.getByRole("switch", { name: "Show zoom control" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().zoomControl))
    .toBe(false);
  await chooseSetting(page, "Zoom control side", "Left");
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__map.getOptions().zoomControlOptions?.position,
      ),
    )
    .toBe("left-top");

  await page.getByRole("switch", { name: "Show map type control" }).click();
  await chooseSetting(page, "Map type control side", "Left");
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().mapTypeControl))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__map.getOptions().mapTypeControlOptions?.position,
      ),
    )
    .toBe("left-top");

  await page.reload();
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().zoomControl))
    .toBe(false);
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__map.getOptions().zoomControlOptions?.position,
      ),
    )
    .toBe("left-top");
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().mapTypeControl))
    .toBe(false);
});

test("motion applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  const html = page.locator("html");
  const trigger = page.getByRole("button", { name: "Settings" });
  const durations = () =>
    trigger.evaluate((element) =>
      getComputedStyle(element).transitionDuration
        .split(",")
        .map((value) => value.trim()),
    );
  await expect(html).toHaveAttribute("data-motion", "system");
  expect(await durations()).not.toEqual(["0s"]);

  await openPanel(page);
  await chooseSetting(page, "Motion", "Reduced");
  await expect(html).toHaveAttribute("data-motion", "reduced");
  await expect
    .poll(async () => (await durations()).every((value) => value === "0s"))
    .toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await chooseSetting(page, "Motion", "Full");
  await expect(html).toHaveAttribute("data-motion", "full");
  await expect
    .poll(async () => (await durations()).every((value) => value !== "0s"))
    .toBe(true);

  await page.reload();
  await openSettingsMap(page);
  await expect(html).toHaveAttribute("data-motion", "full");
  await expect
    .poll(async () => (await durations()).every((value) => value !== "0s"))
    .toBe(true);

  await openPanel(page);
  await chooseSetting(page, "Motion", "System");
  await expect(html).toHaveAttribute("data-motion", "system");
  await expect
    .poll(async () => (await durations()).every((value) => value === "0s"))
    .toBe(true);
});

test("reset restores every default and keeps them after reload", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openSettingsMap(page);
  await openPanel(page);

  await chooseSetting(page, "Theme", "Dark");
  await chooseSetting(page, "Accent", "Violet");
  await chooseSetting(page, "Map type", "Satellite");
  await page.getByRole("switch", { name: "Show grid" }).click();
  const slider = page.getByRole("slider", { name: "Grid strength" });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("ArrowRight");
  }
  await page.getByRole("switch", { name: "Show zoom control" }).click();
  await chooseSetting(page, "Zoom control side", "Left");
  await page.getByRole("switch", { name: "Show map type control" }).click();
  await chooseSetting(page, "Map type control side", "Left");
  await chooseSetting(page, "Motion", "Reduced");

  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.accent))
    .toBe("violet");

  await page.getByRole("button", { name: "Reset settings" }).click();

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expect(html).toHaveAttribute("data-motion", "system");
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBe("green");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(ROADMAP_GRID);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeOpacity))
    .toBe(1);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().zoomControl))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getOptions().mapTypeControl))
    .toBe(true);
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__map.getOptions().zoomControlOptions?.position,
      ),
    )
    .toBe("right-top");

  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}").state.settings,
    STORE_KEY,
  );
  expect(saved).toEqual(defaultPersistedState().settings);

  await page.reload();
  await openSettingsMap(page);
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(ROADMAP_GRID);
  expect(await page.evaluate(() => window.__gridLog.visible)).toBe(true);
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__map.getOptions().zoomControlOptions?.position,
      ),
    )
    .toBe("right-top");
});
