import { expect, test, type Page } from "@playwright/test";
import { openMap } from "./support";

interface LocateLog {
  requests: number;
  queries: number;
}

declare global {
  interface Window {
    __locateLog: LocateLog;
  }
}

type LocateStub = "prompt" | "granted" | "denied" | "unavailable" | "timeout";

const LAGOS = { latitude: 9.0765, longitude: 7.3986, accuracy: 30 };

async function stubLocate(
  page: Page,
  stub: LocateStub,
  accuracy = LAGOS.accuracy,
): Promise<void> {
  await page.addInitScript(({ mode, accuracy: nextAccuracy }) => {
    const log: LocateLog = { requests: 0, queries: 0 };
    window.__locateLog = log;

    if (mode === "unavailable") {
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: undefined,
      });
      return;
    }

    const originalQuery = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = ((descriptor: PermissionDescriptor) => {
      if (descriptor.name !== "geolocation") {
        return originalQuery(descriptor);
      }
      log.queries += 1;
      return Promise.resolve({
        state:
          mode === "denied" || mode === "prompt" ? mode : "granted",
      } as PermissionStatus);
    }) as typeof navigator.permissions.query;

    const geolocation = navigator.geolocation;
    if (mode === "timeout") {
      geolocation.getCurrentPosition = (success, error) => {
        log.requests += 1;
        error?.({
          code: 3,
          message: "timeout",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError);
      };
      return;
    }
    if (mode === "prompt") {
      geolocation.getCurrentPosition = () => {
        log.requests += 1;
      };
      return;
    }
    const originalPosition = geolocation.getCurrentPosition.bind(geolocation);
    geolocation.getCurrentPosition = (success, error, options) => {
      log.requests += 1;
      originalPosition(
        (position) => {
          success({
            coords: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: nextAccuracy,
            },
          } as GeolocationPosition);
        },
        error,
        options,
      );
    };
  }, { mode: stub, accuracy });
}

async function locateLog(page: Page): Promise<LocateLog> {
  return page.evaluate(() => window.__locateLog);
}

function locateControl(page: Page) {
  return page.getByTestId("map-control-locate");
}

async function expectLocateMessage(
  page: Page,
  copy: string,
  action: string,
): Promise<void> {
  const dialog = page.getByTestId("locate-dialog");
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId("locate-copy")).toHaveText(copy);
  await expect(page.getByTestId("locate-action")).toHaveText(action);
}

test.describe("locate", () => {
  test.use({
    permissions: ["geolocation"],
    geolocation: LAGOS,
  });

  test("loads without asking for permission", async ({ page }) => {
    await stubLocate(page, "granted");
    await openMap(page);

    await expect(locateControl(page)).toBeVisible();
    await expect(page.getByTestId("locate-dialog")).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await locateLog(page)).toEqual({ requests: 0, queries: 0 });

    await locateControl(page).click();
    await expect
      .poll(() => locateLog(page))
      .toEqual({ requests: 1, queries: 1 });
  });

  test("prompt explains the browser prompt before asking", async ({ page }) => {
    await stubLocate(page, "prompt");
    await openMap(page);
    await locateControl(page).click();

    await expectLocateMessage(
      page,
      "Your browser will ask for location access. Allow it to find your cell.",
      "Allow location",
    );
    expect((await locateLog(page)).requests).toBe(0);

    await page.getByTestId("locate-action").click();
    await expect
      .poll(() => locateLog(page))
      .toEqual({ requests: 1, queries: 1 });
    await expect(page.getByTestId("locate-copy")).toHaveText(
      "Finding your location.",
    );
  });

  test("granted centres on and selects the cell at the position", async ({
    page,
  }) => {
    await stubLocate(page, "granted");
    await openMap(page);
    await locateControl(page).click();

    await expectLocateMessage(
      page,
      "Location found. The map is centred on your cell.",
      "Dismiss",
    );
    await expect(page.getByTestId("locate-accuracy")).toHaveText(
      "Accurate to about 30 m.",
    );
    await expect(page.getByTestId("locate-accuracy")).toHaveAttribute(
      "data-quality",
      "close",
    );
    await expect
      .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
      .toBe(true);

    const cell = await page.evaluate(() => {
      const ring = window.__gridLog.selected?.geometry.coordinates[0] ?? [];
      const points = ring.slice(0, -1);
      return {
        lat: points.reduce((sum, point) => sum + point[1], 0) / points.length,
        lng: points.reduce((sum, point) => sum + point[0], 0) / points.length,
      };
    });
    expect(cell.lat).toBeCloseTo(LAGOS.latitude, 4);
    expect(cell.lng).toBeCloseTo(LAGOS.longitude, 4);

    await expect
      .poll(async () => {
        const center = await page.evaluate(() => window.__map.getCenter());
        if (!center) {
          return Number.POSITIVE_INFINITY;
        }
        return Math.max(
          Math.abs(center.lat - cell.lat),
          Math.abs(center.lng - cell.lng),
        );
      })
      .toBeLessThan(0.000001);

    await page.getByTestId("locate-action").click();
    await expect(page.getByTestId("locate-dialog")).toHaveCount(0);
  });

  test("shows the reported location accuracy on the map", async ({ page }) => {
    await stubLocate(page, "granted");
    await openMap(page);
    expect(await page.evaluate(() => window.__accuracyLog ?? null)).toBeNull();

    await locateControl(page).click();

    await expect
      .poll(() => page.evaluate(() => window.__accuracyLog?.radius ?? 0))
      .toBe(LAGOS.accuracy);
    const circle = await page.evaluate(() => window.__accuracyLog);
    if (!circle?.center) {
      throw new Error("no accuracy circle");
    }
    expect(circle.center.lat).toBeCloseTo(LAGOS.latitude, 5);
    expect(circle.center.lng).toBeCloseTo(LAGOS.longitude, 5);
    expect(circle.fillOpacity).toBeGreaterThan(0);
    expect(circle.fillOpacity).toBeLessThan(0.2);
  });

  test("highlights a low accuracy reading", async ({ page }) => {
    await stubLocate(page, "granted", 800);
    await openMap(page);
    await locateControl(page).click();

    const accuracy = page.getByTestId("locate-accuracy");
    await expect(accuracy).toHaveText("Accurate to about 800 m.");
    await expect(accuracy).toHaveAttribute("data-quality", "wide");
    await expect(accuracy).toHaveClass(/bg-destructive/);
  });

  test("denied explains how to allow location and offers a retry", async ({
    page,
  }) => {
    await stubLocate(page, "denied");
    await openMap(page);
    await locateControl(page).click();

    await expectLocateMessage(
      page,
      "Location access is blocked. Allow location for this site in your browser settings, then try again.",
      "Try again",
    );
    expect((await locateLog(page)).requests).toBe(0);
  });

  test("unavailable explains that the browser has no location", async ({
    page,
  }) => {
    await stubLocate(page, "unavailable");
    await openMap(page);
    await locateControl(page).click();

    await expectLocateMessage(
      page,
      "Location is not available in this browser.",
      "Dismiss",
    );
    await page.getByTestId("locate-action").click();
    await expect(page.getByTestId("locate-dialog")).toHaveCount(0);
  });

  test("timeout explains that location took too long and offers a retry", async ({
    page,
  }) => {
    await stubLocate(page, "timeout");
    await openMap(page);
    await locateControl(page).click();

    await expectLocateMessage(
      page,
      "Location took too long. Check your connection and try again.",
      "Try again",
    );
    expect((await locateLog(page)).requests).toBe(1);

    await page.getByTestId("locate-action").click();
    await expect.poll(() => locateLog(page)).toEqual({
      requests: 2,
      queries: 2,
    });
    await expectLocateMessage(
      page,
      "Location took too long. Check your connection and try again.",
      "Try again",
    );
  });
});
