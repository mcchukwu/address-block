import { expect, test, type Page } from "@playwright/test";
import { defaultPersistedState } from "../app/store-schema";
import {
  expectNoAxeViolationsIn,
  settleAnimations,
  stubGoogleMaps,
} from "./support";

const STORE_KEY = "address-block:store";

function gridToken(page: Page, name: string): Promise<string> {
  return page.evaluate((token) => {
    const host = document.querySelector<HTMLElement>(
      '[data-testid="map-host"]',
    );
    return getComputedStyle(host ?? document.documentElement)
      .getPropertyValue(token)
      .trim();
  }, name);
}

async function openSettingsMap(page: Page): Promise<void> {
  await stubGoogleMaps(page);
  await page.goto("/map");
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.__map?.mounts().length ?? 0))
    .toBeGreaterThan(0);
}

async function openPanel(page: Page): Promise<void> {
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  await page.getByTestId("settings-trigger").click();
  await expect(page.getByTestId("settings-panel")).toBeVisible();
  await settleAnimations(page.getByTestId("settings-panel"));
}

async function chooseSetting(
  page: Page,
  control: string,
  option: string,
): Promise<void> {
  await page.getByRole("combobox", { name: control, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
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
  await expect(panel).toHaveAttribute("data-vaul-snap-points", "false");
  await expect(page.locator('[data-slot="dialog-content"]')).toHaveCount(0);
  await expect
    .poll(async () => {
      const current = await panel.boundingBox();
      return current ? Math.abs(current.y + current.height - 844) : 999;
    })
    .toBeLessThanOrEqual(1);
  const settled = await panel.boundingBox();
  if (!settled) throw new Error("settings drawer has no box");
  expect(settled.y).toBeGreaterThanOrEqual(64);
  expect(settled.height).toBeGreaterThan(400);
  expect(settled.height).toBeLessThanOrEqual(844 - 64);
  await expectNoAxeViolationsIn(page, '[data-testid="settings-panel"]');
});

test("the mobile saved drawer fits its content instead of the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSettingsMap(page);
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  await page.getByTestId("saved-trigger").click();
  const panel = page.getByTestId("saved-panel");
  await expect(panel).toBeVisible();
  await settleAnimations(panel);

  const box = await panel.boundingBox();
  if (!box) throw new Error("saved drawer has no box");
  expect(box.height).toBeLessThan(360);
  expect(box.y + box.height).toBeCloseTo(844, 0);

  const gap = await panel.evaluate((element) => {
    const footer = element.querySelector("footer");
    const last = element.querySelector('[data-testid="saved-empty"]');
    if (!footer || !last) return -1;
    return footer.getBoundingClientRect().top -
      last.getBoundingClientRect().bottom;
  });
  expect(gap).toBeLessThan(48);
});

test("drawer headers and their actions share one left edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSettingsMap(page);
  await page.getByTestId("nav-trigger").click();
  await page.getByTestId("settings-trigger").click();
  const panel = page.getByTestId("settings-panel");
  await expect(panel).toBeVisible();
  await settleAnimations(panel);

  const edges = await panel.evaluate((element) => {
    const read = (selector: string) => {
      const target = element.querySelector(selector);
      return target ? target.getBoundingClientRect().left : -1;
    };
    return {
      title: read('[data-slot="drawer-title"]'),
      description: read('[data-slot="drawer-description"]'),
      label: read("[data-settings-label]"),
      footer: read("footer button"),
    };
  });
  expect(edges.title).toBeCloseTo(edges.description, 0);
  expect(edges.title).toBeCloseTo(edges.label, 0);
  expect(edges.title).toBeCloseTo(edges.footer, 0);

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "Map type" }).click();
  const sheet = page.getByTestId("action-sheet");
  await expect(sheet).toBeVisible();
  await settleAnimations(sheet);
  const sheetBox = await sheet.boundingBox();
  if (!sheetBox) throw new Error("action sheet has no box");
  expect(sheetBox.height).toBeLessThan(500);
  const actionEdges = await sheet.evaluate((element) => {
    const read = (selector: string) => {
      const target = element.querySelector(selector);
      return target ? target.getBoundingClientRect().left : -1;
    };
    return {
      title: read('[data-slot="drawer-title"]'),
      description: read('[data-slot="drawer-description"]'),
      action: read("button"),
    };
  });
  expect(actionEdges.title).toBeCloseTo(actionEdges.description, 0);
  expect(actionEdges.title).toBeCloseTo(actionEdges.action, 0);
});

test("wide dialog headers and their actions share one left edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSettingsMap(page);
  await openPanel(page);

  const panel = page.getByTestId("settings-panel");
  const edges = await panel.evaluate((element) => {
    const read = (selector: string) => {
      const target = element.querySelector(selector);
      return target ? target.getBoundingClientRect().left : -1;
    };
    return {
      title: read('[data-slot="dialog-title"]'),
      description: read('[data-slot="dialog-description"]'),
      footer: read("footer button"),
    };
  });
  expect(edges.title).toBeCloseTo(edges.description, 0);
  expect(edges.title).toBeCloseTo(edges.footer, 0);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await page.getByRole("button", { name: "Map type" }).click();
  const sheet = page.getByTestId("action-sheet");
  await expect(sheet).toBeVisible();
  await settleAnimations(sheet);
  const actionEdges = await sheet.evaluate((element) => {
    const read = (selector: string) => {
      const target = element.querySelector(selector);
      return target ? target.getBoundingClientRect().left : -1;
    };
    return {
      title: read('[data-slot="dialog-title"]'),
      description: read('[data-slot="dialog-description"]'),
      action: read("button"),
    };
  });
  expect(actionEdges.title).toBeCloseTo(actionEdges.description, 0);
  expect(actionEdges.title).toBeCloseTo(actionEdges.action, 0);
});

test("the settings drawer fits a 320 px screen with a pinned footer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await openSettingsMap(page);
  await openPanel(page);

  const panel = page.getByTestId("settings-panel");
  const scroller = page.getByTestId("settings-scroll");
  await expect(scroller).toBeVisible();
  await expect
    .poll(async () => {
      const box = await panel.boundingBox();
      return box ? Math.round(box.y + box.height) : 9_999;
    })
    .toBeLessThanOrEqual(845);
  const metrics = await panel.evaluate((element) => {
    const footer = element.querySelector<HTMLElement>(
      '[data-testid="settings-footer"]',
    );
    const viewport = window.innerHeight;
    const labels = Array.from(
      element.querySelectorAll<HTMLElement>("[data-settings-label]"),
    ).map((label) => ({
      text: label.textContent?.trim() ?? "",
      clipped: label.scrollWidth > label.clientWidth + 1,
    }));
    return {
      panelOverflow: element.scrollWidth - element.clientWidth,
      panelOverflowY: getComputedStyle(element).overflowY,
      footerTop: footer?.getBoundingClientRect().top ?? -1,
      footerBottom: footer?.getBoundingClientRect().bottom ?? -1,
      viewport,
      labels: labels.filter((label) => label.clipped),
    };
  });
  expect(metrics.labels).toEqual([]);
  expect(metrics.panelOverflow).toBeLessThanOrEqual(1);
  expect(metrics.panelOverflowY).toBe("hidden");
  expect(metrics.footerTop).toBeGreaterThan(0);
  expect(metrics.footerBottom).toBeLessThanOrEqual(metrics.viewport + 1);
  expect(metrics.footerBottom).toBeGreaterThan(metrics.footerTop);

  const scroll = await scroller.evaluate((element) => ({
    height: element.scrollHeight - element.clientHeight,
    overflow: getComputedStyle(element).overflowY,
  }));
  expect(scroll.overflow).toBe("auto");
  expect(scroll.height).toBeLessThanOrEqual(1);
});

test("the settings surface keeps focus inside and returns it on close", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openSettingsMap(page);
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  const trigger = page.getByTestId("settings-trigger");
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
  await expect(page.getByTestId("nav-trigger")).toBeFocused();
});

test("the theme control is present while accent stays absent", async ({
  page,
}) => {
  await openSettingsMap(page);
  await openPanel(page);

  const theme = page.getByRole("group", { name: "Theme" });
  await expect(theme).toBeVisible();
  for (const name of ["System", "Light", "Dark"]) {
    await expect(theme.getByRole("button", { name })).toBeVisible();
  }
  await expect(page.getByRole("combobox", { name: "Accent" })).toHaveCount(0);
  await expect(
    page.getByRole("combobox", { name: "Motion", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBeUndefined();
});

test("map type applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  const roadmapGrid = await gridToken(page, "--map-grid-roadmap");
  const satelliteGrid = await gridToken(page, "--map-grid-satellite");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(roadmapGrid);

  await openPanel(page);
  await chooseSetting(page, "Map type", "Satellite");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(satelliteGrid);
  expect(await page.evaluate(() => window.__map.getMapTypeId())).toBe(
    "satellite",
  );

  await page.reload();
  await openSettingsMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(satelliteGrid);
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
  await expect(page.getByTestId("map-control-zoom")).toBeVisible();
  await expect(page.getByTestId("map-control-map-type")).toBeVisible();

  await openPanel(page);
  await page.getByRole("switch", { name: "Show zoom control" }).click();
  await expect(page.getByTestId("map-control-zoom")).toHaveCount(0);
  await expect(page.getByTestId("map-control-map-type")).toBeVisible();
  await page.getByRole("switch", { name: "Show zoom control" }).click();
  await expect(page.getByTestId("map-control-zoom")).toBeVisible();
  await chooseSetting(page, "Zoom control side", "Left");
  await expect
    .poll(() =>
      page
        .getByTestId("map-control-zoom")
        .getAttribute("data-side"),
    )
    .toBe("left");

  await page.getByRole("switch", { name: "Show map type control" }).click();
  await expect(page.getByTestId("map-control-map-type")).toHaveCount(0);
  await expect(page.getByTestId("map-control-zoom")).toBeVisible();

  await page.reload();
  await openSettingsMap(page);
  await expect
    .poll(() =>
      page
        .getByTestId("map-control-zoom")
        .getAttribute("data-side"),
    )
    .toBe("left");
  await expect(page.getByTestId("map-control-map-type")).toHaveCount(0);
});

test("locate and check spot follow their visibility settings", async ({
  page,
}) => {
  await openSettingsMap(page);
  const locate = page.getByTestId("map-control-locate");
  const checkSpot = page.getByTestId("map-control-check-spot");
  await expect(locate).toBeVisible();
  await expect(checkSpot).toBeVisible();

  await openPanel(page);
  await expect(
    page.getByText("Show locate control", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Show check spot", { exact: true }),
  ).toBeVisible();
  await page.getByRole("switch", { name: "Show locate control" }).click();
  await expect(locate).toHaveCount(0);
  await expect(checkSpot).toBeVisible();

  await page.getByRole("switch", { name: "Show check spot" }).click();
  await expect(checkSpot).toHaveCount(0);

  await page.reload();
  await openSettingsMap(page);
  await expect(locate).toHaveCount(0);
  await expect(checkSpot).toHaveCount(0);
});

test("motion applies at once and survives reload", async ({ page }) => {
  await openSettingsMap(page);
  const html = page.locator("html");
  const trigger = page.getByTestId("nav-trigger");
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
  await page.getByRole("switch", { name: "Show locate control" }).click();
  await page.getByRole("switch", { name: "Show check spot" }).click();
  await chooseSetting(page, "Motion", "Reduced");
  await page
    .getByRole("group", { name: "Theme" })
    .getByRole("button", { name: "Light" })
    .click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  await page.getByRole("button", { name: "Reset settings" }).click();

  const html = page.locator("html");
  const roadmapGrid = await gridToken(page, "--map-grid-roadmap");
  await expect(html).toHaveClass(/\bdark\b/);
  await expect(html).toHaveAttribute("data-motion", "system");
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBeUndefined();
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(roadmapGrid);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeOpacity))
    .toBe(1);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => window.__map.getMapTypeId()))
    .toBe("roadmap");
  await expect(page.getByTestId("map-control-zoom")).toBeVisible();
  await expect(page.getByTestId("map-control-map-type")).toBeVisible();
  await expect(page.getByTestId("map-control-locate")).toBeVisible();
  await expect(page.getByTestId("map-control-check-spot")).toBeVisible();
  await expect
    .poll(() => page.getByTestId("map-control-zoom").getAttribute("data-side"))
    .toBe("right");
  await expect
    .poll(() =>
      page.getByTestId("map-control-map-type").getAttribute("data-side"),
    )
    .toBe("right");

  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}").state.settings,
    STORE_KEY,
  );
  expect(saved).toEqual(defaultPersistedState().settings);

  await page.reload();
  await openSettingsMap(page);
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
    .toBe(roadmapGrid);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.visible))
    .toBe(true);
  await expect
    .poll(() => page.getByTestId("map-control-zoom").getAttribute("data-side"))
    .toBe("right");
});
