import { expect, test, type Page } from "@playwright/test";
import type {
  MeasurementEvent,
  MeasurementProperties,
} from "../app/measurement/measurement";
import { SAMPLE_ADDRESS } from "../app/sample-address";
import {
  openMap,
  stubGoogleMaps,
  stubPosition,
  waitForLandingHydration,
} from "./support";

interface CapturedEvent {
  event: MeasurementEvent;
  properties: MeasurementProperties;
}

declare global {
  interface Window {
    __measurementEvents?: CapturedEvent[];
  }
}

async function captureEvents(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const events: CapturedEvent[] = [];
    window.__measurementEvents = events;
    window.__measurement = {
      sink: (event, properties) => {
        events.push({ event, properties });
      },
    };
  });
}

function captured(page: Page): Promise<CapturedEvent[]> {
  return page.evaluate(() => window.__measurementEvents ?? []);
}

function count(
  events: CapturedEvent[],
  event: string,
  surface?: string,
): number {
  return events.filter(
    (entry) =>
      entry.event === event &&
      (surface === undefined || entry.properties.surface === surface),
  ).length;
}

async function waitForSelection(page: Page): Promise<void> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map centre");
  await page.evaluate(({ lat, lng }) => {
    window.__map.clickAt(lat, lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog?.selected !== null))
    .toBe(true);
}

test.describe("measurement", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("the campaign tag is captured once and rides later events", async ({
    page,
  }) => {
    await captureEvents(page);
    await stubGoogleMaps(page);
    await page.goto("/?utm_campaign=spring_launch");
    await waitForLandingHydration(page);
    await page.getByRole("link", { name: "Try an example" }).click();
    await expect(page.getByTestId("map-host")).toBeVisible();

    await page.getByTestId("copy-address").click();
    await expect(page.getByTestId("copy-status")).toHaveText(
      "Address copied.",
    );

    const events = await captured(page);
    expect(events.length).toBeGreaterThan(0);
    for (const entry of events) {
      expect(entry.properties.campaign, entry.event).toBe("spring_launch");
      expect(Object.keys(entry.properties).sort()).toEqual([
        "campaign",
        "surface",
      ]);
    }

    const payload = JSON.stringify(events);
    expect(payload).not.toContain(SAMPLE_ADDRESS);
    expect(payload).not.toMatch(/-?\d{1,3}\.\d{3,}/);
  });

  test("returned, map_opened and map_loaded fire once per visit", async ({
    page,
  }) => {
    await captureEvents(page);
    await page.addInitScript(() => {
      localStorage.setItem(
        "address-block:store",
        JSON.stringify({
          version: 5,
          state: {
            settings: { theme: "dark" },
            selectedCell: null,
            camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 12 },
            saved: [],
          },
        }),
      );
    });
    await stubGoogleMaps(page);
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: "Find my four words" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Open the map" }).click();
    await expect
      .poll(() => page.evaluate(() => typeof window.__map?.getCenter))
      .toBe("function");
    await expect
      .poll(async () => count(await captured(page), "map_loaded", "map"))
      .toBe(1);

    const events = await captured(page);
    expect(count(events, "returned", "landing")).toBe(1);
    expect(count(events, "map_opened", "map")).toBe(1);
    expect(count(events, "map_loaded", "map")).toBe(1);
  });

  test("selected and copied fire once per action", async ({ page }) => {
    await captureEvents(page);
    await openMap(page);
    await waitForSelection(page);

    let events = await captured(page);
    expect(count(events, "selected", "map")).toBe(1);

    await page.getByTestId("copy-address").click();
    await expect(page.getByTestId("copy-status")).toHaveText(
      "Address copied.",
    );
    events = await captured(page);
    expect(count(events, "copied", "address")).toBe(1);

    await page
      .getByTestId("share-coach")
      .getByRole("button", { name: "Got it" })
      .click();
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByTestId("more-copy-link").click();
    await expect(page.getByTestId("action-status")).toHaveText("Link copied.");
    events = await captured(page);
    expect(count(events, "copied", "link")).toBe(1);
  });

  test("example_tried and dev_interest fire once per action", async ({
    page,
  }) => {
    await captureEvents(page);
    await stubGoogleMaps(page);
    await page.goto("/");
    await waitForLandingHydration(page);

    await page.getByRole("link", { name: "Try an example" }).click();
    await expect(page.getByTestId("map-host")).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("heading", { level: 1, name: /Every 3 metres/ }),
    ).toBeVisible();

    await page.context().route("https://github.com/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "ok" }),
    );
    const popupPromise = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Tell us what you need" }).click();
    const popup = await popupPromise;
    await popup.close();

    const events = await captured(page);
    expect(count(events, "example_tried", "landing")).toBe(1);
    expect(count(events, "dev_interest", "landing")).toBe(1);
  });

  test("embed_used fires once when the embed route loads", async ({ page }) => {
    await captureEvents(page);
    await stubGoogleMaps(page);
    await stubPosition(page, null);
    await page.goto("/embed");
    await expect(page.getByTestId("map-host")).toBeVisible();

    await expect
      .poll(async () => count(await captured(page), "embed_used", "embed"))
      .toBe(1);
  });

  test("shared fires once per share action", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
    });
    await captureEvents(page);
    await openMap(page);
    await waitForSelection(page);

    await page.context().route("https://wa.me/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/html", body: "ok" }),
    );
    await page.getByRole("button", { name: "Share" }).click();
    await page.getByTestId("share-whatsapp").click();

    const events = await captured(page);
    expect(count(events, "shared", "whatsapp")).toBe(1);
  });

  test("places_request fires once per request", async ({ page }) => {
    await page.route("https://places.googleapis.com/**", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/v1/places:autocomplete") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            suggestions: [
              {
                placePrediction: {
                  placeId: "place-1",
                  text: { text: "London" },
                  structuredFormat: {
                    mainText: { text: "London" },
                    secondaryText: { text: "United Kingdom" },
                  },
                },
              },
            ],
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          location: { latitude: 51.5074, longitude: -0.1278 },
        }),
      });
    });
    await captureEvents(page);
    await openMap(page);

    const input = page.getByTestId("search-input");
    await input.click();
    await input.pressSequentially("London", { delay: 40 });
    const result = page.getByTestId("search-result-place");
    await expect(result).toBeVisible();

    let events = await captured(page);
    expect(count(events, "places_request", "suggest")).toBe(1);
    expect(count(events, "selected")).toBe(0);

    await result.click();
    await expect(page.getByTestId("cell-address")).not.toHaveText(
      SAMPLE_ADDRESS,
    );
    events = await captured(page);
    expect(count(events, "places_request", "resolve")).toBe(1);
    expect(count(events, "selected", "search")).toBe(1);
  });
});
