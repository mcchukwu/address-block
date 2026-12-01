import { expect, test, type Page } from "@playwright/test";
import { openMap, useSystemTheme } from "./support";

async function center(page: Page): Promise<{ lat: number; lng: number }> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) {
    throw new Error("no map center");
  }
  return point;
}

async function selectCentre(page: Page): Promise<void> {
  const point = await center(page);
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
}

/** Selects a different cell so the pulse cannot be the one from page load. */
async function selectNearCentre(page: Page): Promise<void> {
  const before = await page.getByTestId("cell-address").textContent();
  if (before === null) {
    throw new Error("no initial address");
  }
  const point = await center(page);
  const next = { lat: point.lat + 0.0002, lng: point.lng + 0.0002 };
  await page.evaluate((near) => {
    window.__map.clickAt(near.lat, near.lng);
  }, next);
  await expect(page.getByTestId("cell-address")).not.toHaveText(before);
}

function palette(page: Page, type: string) {
  return page.evaluate((next) => {
    const host = document.querySelector<HTMLElement>(
      '[data-testid="map-host"]',
    );
    const style = getComputedStyle(host ?? document.documentElement);
    const read = (role: string) =>
      style.getPropertyValue(`--map-${role}-${next}`).trim();
    return {
      grid: read("grid"),
      hoverFill: read("hover-fill"),
      hoverStroke: read("hover-stroke"),
      selected: read("selected"),
    };
  }, type);
}

test("zoom and map type controls work by pointer", async ({ page }) => {
  await openMap(page);
  const zoom = await page.evaluate(() => window.__map.getZoom());
  if (zoom === null) {
    throw new Error("no zoom");
  }

  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(zoom + 1);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(zoom);

  await page.getByRole("button", { name: "Map type" }).click();
  await expect(page.getByTestId("action-sheet")).toBeVisible();
  await page
    .getByTestId("action-sheet")
    .getByRole("button", { name: "Satellite" })
    .click();
  await expect
    .poll(() => page.evaluate(() => window.__map.getMapTypeId()))
    .toBe("satellite");
});

test("zoom and map type controls work by keyboard", async ({ page }) => {
  await openMap(page);
  const zoom = await page.evaluate(() => window.__map.getZoom());
  if (zoom === null) {
    throw new Error("no zoom");
  }

  await page.getByRole("button", { name: "Zoom in" }).focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(zoom + 1);
  await page.getByRole("button", { name: "Zoom out" }).focus();
  await page.keyboard.press(" ");
  await expect
    .poll(() => page.evaluate(() => window.__map.getZoom()))
    .toBe(zoom);

  await page.getByRole("button", { name: "Map type" }).focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByTestId("action-sheet");
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Satellite" }).focus();
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.evaluate(() => window.__map.getMapTypeId()))
    .toBe("satellite");
});

test("native map controls are absent while the kit controls stay", async ({
  page,
}) => {
  await openMap(page);
  const options = await page.evaluate(() => window.__map.getOptions());
  expect(options.disableDefaultUI).toBe(true);
  expect(options.zoomControl).toBe(false);
  expect(options.mapTypeControl).toBe(false);
  expect(options.streetViewControl).toBe(false);
  expect(options.fullscreenControl).toBe(false);
  await expect(page.getByTestId("map-control-zoom")).toBeVisible();
  await expect(page.getByTestId("map-control-map-type")).toBeVisible();
  expect(options.controlSize).toBe(36);
});

test("the menu and map controls share one hover treatment", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Hover is pointer-only.");
  await useSystemTheme(page);
  await page.emulateMedia({ colorScheme: "light" });
  await openMap(page);
  const nav = page.getByTestId("nav-trigger");
  const brand = page.getByTestId("brand-home");
  const brandSurface = page.getByTestId("brand-surface");
  const zoom = page.getByRole("button", { name: "Zoom in" });
  const background = (locator: ReturnType<Page["locator"]>) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  const iconColor = (locator: ReturnType<Page["locator"]>) =>
    locator.evaluate((element) => getComputedStyle(element).color);

  // The same colour can serialise as oklch or oklab depending on the property
  // that produced it. Compare the rendered pixels, not the spelling.
  async function sameColor(first: string, second: string): Promise<boolean> {
    return page.evaluate(
      ([left, right]) => {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext("2d");
        if (!context) {
          return left === right;
        }
        const pixels = (value: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = value;
          context.fillRect(0, 0, 1, 1);
          return Array.from(context.getImageData(0, 0, 1, 1).data).join(",");
        };
        return pixels(left) === pixels(right);
      },
      [first, second],
    );
  }

  async function compare(): Promise<{ background: string; icon: string }> {
    await nav.hover();
    await page.waitForTimeout(200);
    const navHover = await background(nav);
    const navIcon = await iconColor(nav.locator(".menu-glyph"));
    await zoom.hover();
    await page.waitForTimeout(200);
    const zoomHover = await background(zoom);
    const zoomIcon = await iconColor(zoom.locator("svg"));
    await brand.hover();
    await page.waitForTimeout(200);
    const brandHover = await background(brandSurface);
    const brandIcon = await iconColor(
      brandSurface.locator('[data-brand-mark="mark"]'),
    );
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        foreground: style.getPropertyValue("--foreground").trim(),
        card: style.getPropertyValue("--card").trim(),
      };
    });

    expect(await sameColor(zoomHover, navHover)).toBe(true);
    expect(await sameColor(zoomIcon, navIcon)).toBe(true);
    expect(await sameColor(brandHover, tokens.foreground)).toBe(true);
    expect(await sameColor(brandIcon, tokens.card)).toBe(true);
    expect(await sameColor(brandHover, navHover)).toBe(false);
    expect(zoomHover).not.toBe("rgba(0, 0, 0, 0)");
    return { background: navHover, icon: navIcon };
  }

  const light = await compare();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const dark = await compare();
  expect(dark.background).not.toBe(light.background);

  await nav.click();
  const close = page.getByTestId("nav-close");
  await close.hover();
  await page.waitForTimeout(200);
  expect(await sameColor(await background(close), dark.background)).toBe(true);
  expect(await sameColor(await iconColor(close.locator(".menu-glyph")), dark.icon)).toBe(
    true,
  );
  await page.keyboard.press("Escape");
});

test("the controls stack and share one width", async ({ page }) => {
  await openMap(page);
  const zoom = await page.getByTestId("map-control-zoom").boundingBox();
  const mapType = await page
    .getByTestId("map-control-map-type-shell")
    .boundingBox();
  const locate = await page.getByTestId("map-control-locate").boundingBox();
  if (!zoom || !mapType || !locate) {
    throw new Error("map controls have no box");
  }
  expect(zoom.width).toBe(44);
  expect(mapType.width).toBe(44);
  expect(zoom.x).toBeCloseTo(mapType.x, 0);
  expect(locate.x).toBeCloseTo(mapType.x, 0);
  expect(mapType.y).toBeGreaterThanOrEqual(zoom.y + zoom.height);
  expect(locate.y).toBeGreaterThanOrEqual(mapType.y + mapType.height);
});

test("grid, hover and selected colours come from tokens for every type and theme", async ({
  page,
  isMobile,
}) => {
  await useSystemTheme(page);
  await page.emulateMedia({ colorScheme: "light" });
  await openMap(page);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog?.grid !== null))
    .toBe(true);

  const types = ["roadmap", "terrain", "satellite", "hybrid"] as const;
  const box = await page.getByTestId("map-host").boundingBox();
  if (!box) {
    throw new Error("map host has no box");
  }
  const hoverPoint = {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  };

  async function check(type: (typeof types)[number]): Promise<void> {
    const tokens = await palette(page, type);
    await page.evaluate((next) => window.__map.setMapType(next), type);
    await expect
      .poll(() => page.evaluate(() => window.__gridLog.style?.strokeColor))
      .toBe(tokens.grid);

    if (!isMobile) {
      await page.mouse.move(hoverPoint.x, hoverPoint.y);
      await expect
        .poll(() => page.evaluate(() => window.__gridLog.hover !== null))
        .toBe(true);
      const hover = await page.evaluate(() => window.__gridLog.hoverStyle);
      expect(hover?.fillColor).toBe(tokens.hoverFill);
      expect(hover?.strokeColor).toBe(tokens.hoverStroke);
    }

    await selectCentre(page);
    await expect
      .poll(() =>
        page.evaluate(() => window.__gridLog.selectedStyle?.strokeColor),
      )
      .toBe(tokens.selected);
  }

  for (const type of types) {
    await check(type);
  }

  const mounts = await page.evaluate(() => window.__mapStats.mounts.length);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect
    .poll(() => page.evaluate(() => window.__mapStats.mounts.length))
    .toBeGreaterThan(mounts);
  await expect(page.getByTestId("map-host")).toHaveAttribute(
    "data-tile-theme",
    "dark",
  );

  for (const type of types) {
    await check(type);
  }
});

test("the selection pulse plays once on the selected cell", async ({ page }) => {
  await openMap(page);
  await selectNearCentre(page);
  const pulse = page.getByTestId("selection-pulse");
  await expect.poll(() => pulse.count()).toBe(1);
  const animation = await pulse.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      iterations: style.animationIterationCount,
    };
  });
  expect(animation.name).toBe("selection-pulse");
  expect(animation.iterations).toBe("1");
  await expect(pulse).toHaveCount(0, { timeout: 2500 });
});

test("the selection pulse is off under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMap(page);
  await selectNearCentre(page);
  await expect(page.getByTestId("selection-pulse")).toHaveCount(0);
});

test("a theme change remounts the map with the dark color scheme", async ({
  page,
}) => {
  await useSystemTheme(page);
  await page.emulateMedia({ colorScheme: "light" });
  await openMap(page);
  await selectCentre(page);
  const selected = await page.evaluate(
    () => window.__gridLog.selected?.geometry.coordinates,
  );
  const point = await center(page);
  const moved = { lat: point.lat + 0.0002, lng: point.lng + 0.0002 };
  await page.evaluate((next) => window.__map.panTo(next.lat, next.lng), moved);
  await page.waitForTimeout(400);
  const mounts = await page.evaluate(() => window.__mapStats.mounts.length);
  expect(
    await page.evaluate(() => window.__mapStats.mounts.at(-1)?.colorScheme),
  ).toBe("LIGHT");

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect
    .poll(() => page.evaluate(() => window.__mapStats.mounts.length))
    .toBeGreaterThan(mounts);
  await expect(page.getByTestId("map-host")).toHaveAttribute(
    "data-tile-theme",
    "dark",
  );
  expect(
    await page.evaluate(() => window.__mapStats.mounts.at(-1)?.colorScheme),
  ).toBe("DARK");
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);

  expect(
    await page.evaluate(() => window.__gridLog.selected?.geometry.coordinates),
  ).toEqual(selected);
  const current = await center(page);
  expect(current.lat).toBeCloseTo(moved.lat, 10);
  expect(current.lng).toBeCloseTo(moved.lng, 10);
});
