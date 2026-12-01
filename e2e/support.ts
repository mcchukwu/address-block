import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SAMPLE_ADDRESS } from "../app/sample-address";

interface Feature {
  type: "Feature";
  id: string;
  geometry: { type: string; coordinates: number[][][] };
}

interface MapStats {
  mounts: Array<{
    lat: number;
    lng: number;
    zoom: number;
    mapId: string;
    colorScheme: string | null;
  }>;
  centers: Array<{ lat: number; lng: number }>;
}

interface GridLog {
  grid: Feature | null;
  selected: Feature | null;
  hover: Feature | null;
  style: {
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
  } | null;
  selectedStyle: { strokeColor?: string; strokeWeight?: number } | null;
  hoverStyle: {
    fillColor?: string;
    fillOpacity?: number;
    strokeColor?: string;
    strokeWeight?: number;
  } | null;
  hoverPoint: { lat: number; lng: number } | null;
  clickPoint: { lat: number; lng: number } | null;
  visible: boolean;
  gridAdds: number;
  draws: number;
}

declare global {
  interface Window {
    __map: {
      panTo: (lat: number, lng: number) => void;
      clickAt: (lat: number, lng: number) => void;
      setZoom: (zoom: number) => void;
      setMapType: (type: string) => void;
      getMapTypeId: () => string | null;
      getOptions: () => {
        disableDefaultUI?: boolean;
        zoomControl?: boolean;
        mapTypeControl?: boolean;
        streetViewControl?: boolean;
        fullscreenControl?: boolean;
        zoomControlOptions?: { position?: string };
        mapTypeControlOptions?: { position?: string };
        controlSize?: number | null;
        minZoom?: number | null;
        restriction?: {
          latLngBounds: {
            north: number;
            south: number;
            west: number;
            east: number;
          };
          strictBounds?: boolean;
        } | null;
      };
      getZoom: () => number | null;
      getCenter: () => { lat: number; lng: number } | null;
      dragStart: () => void;
      mounts: () => MapStats["mounts"];
    };
    __mapStats: MapStats;
    __gridLog: GridLog;
    __accuracyLog: {
      center: { lat: number; lng: number } | null;
      radius: number;
      fillColor?: string;
      fillOpacity?: number;
      strokeColor?: string;
    } | null;
  }
}

const googleMapsStub = readFileSync(
  join(process.cwd(), "e2e", "google-maps.stub.js"),
  "utf8",
);

export async function stubGoogleMaps(page: Page): Promise<void> {
  await page.route("https://maps.googleapis.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: googleMapsStub,
    }),
  );
}

/** The landing marquee only moves after React attaches its effects. */
export async function waitForLandingHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const track = document.querySelector('[data-testid="proof-track"]');
    return track instanceof HTMLElement && track.style.transform !== "";
  });
}


/** Starts with the system theme so media emulation can switch light and dark. */
export async function useSystemTheme(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      "address-block:store",
      JSON.stringify({
        version: 4,
        state: {
          settings: { theme: "system" },
          selectedCell: null,
          camera: null,
          saved: [],
        },
      }),
    );
  });
}

export async function stubPosition(
  page: Page,
  position: { lat: number; lng: number } | null,
): Promise<void> {
  await page.route("**/api/position", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(position ?? {}),
    }),
  );
}

/**
 * Most journeys need a selected cell. They start at the sample address, the
 * way the old default did. Start view journeys pass clean to see the real
 * first visit.
 */
export async function openMap(
  page: Page,
  options: { clean?: boolean; address?: string } = {},
): Promise<void> {
  await stubGoogleMaps(page);
  await page.goto(
    options.clean ? "/map" : `/${options.address ?? SAMPLE_ADDRESS}`,
  );
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => typeof window.__map?.getCenter === "function"),
    )
    .toBe(true);
  if (!options.clean) {
    await expect
      .poll(() => page.evaluate(() => window.__gridLog?.selected !== null))
      .toBe(true);
  }
}

/** Waits for open/close transitions so contrast checks see settled colours. */
export async function settleAnimations(locator: Locator): Promise<void> {
  await locator.evaluate(async (element) => {
    await Promise.all(
      element
        .getAnimations({ subtree: true })
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
}

export async function expectNoHorizontalScroll(page: Page): Promise<void> {  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

export async function expectNoPageScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => ({
    horizontal:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    vertical:
      document.documentElement.scrollHeight -
      document.documentElement.clientHeight,
  }));
  expect(overflow.horizontal, "horizontal overflow").toBeLessThanOrEqual(1);
  expect(overflow.vertical, "vertical overflow").toBeLessThanOrEqual(1);
}

export async function expectContentEdgesOnGrid(
  page: Page,
  selector: string,
): Promise<void> {
  const boxes = await page.evaluate((target) => {
    return Array.from(
      document.querySelectorAll<HTMLElement>(target),
    ).map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        label:
          element.getAttribute("data-testid") ??
          element.className ??
          element.tagName.toLowerCase(),
        edges: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
        },
      };
    });
  }, selector);

  expect(boxes.length, `No content matched ${selector}`).toBeGreaterThan(0);

  const offenders = boxes.flatMap((box) =>
    Object.entries(box.edges).flatMap(([edge, value]) => {
      const offset = Math.abs(value - Math.round(value / 4) * 4);
      return offset > 0.5
        ? [
            `${box.label} ${edge} edge at ${value.toFixed(2)} px, ${offset.toFixed(2)} px off grid`,
          ]
        : [];
    }),
  );

  expect(offenders, `Content edges off the 4 px grid`).toEqual([]);
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const details = results.violations
    .flatMap((violation) =>
      violation.nodes.map(
        (node) => `${violation.id}: ${node.target.join(" ")}`,
      ),
    )
    .join("\n");
  expect(results.violations.map((violation) => violation.id), details).toEqual(
    [],
  );
}

export async function expectNoAxeViolationsIn(
  page: Page,
  selector: string,
): Promise<void> {
  const results = await new AxeBuilder({ page }).include(selector).analyze();
  const details = results.violations
    .flatMap((violation) =>
      violation.nodes.map(
        (node) => `${violation.id}: ${node.target.join(" ")}`,
      ),
    )
    .join("\n");
  expect(results.violations.map((violation) => violation.id), details).toEqual(
    [],
  );
}

export async function openDesign(page: Page): Promise<void> {
  await stubGoogleMaps(page);
  await page.goto("/design");
  await expect(
    page.getByRole("heading", { level: 1, name: "UI kit" }),
  ).toBeVisible();
}

export async function expectTouchTargets(
  page: Page,
  minimum = 44,
): Promise<void> {
  const undersized = await page.evaluate((min) => {
    const selector =
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
    const offenders: string[] = [];
    for (const element of Array.from(
      document.querySelectorAll<HTMLElement>(selector),
    )) {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        rect.width === 0 ||
        rect.height === 0
      ) {
        continue;
      }
      if (rect.width < min || rect.height < min) {
        offenders.push(
          `${element.tagName.toLowerCase()} ${element.textContent?.trim().slice(0, 30) ?? ""} ${Math.round(rect.width)}x${Math.round(rect.height)}`,
        );
      }
    }
    return offenders;
  }, minimum);
  expect(undersized, `Touch targets below ${minimum}px`).toEqual([]);
}
