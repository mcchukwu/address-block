import { expect, test, type Page, type Route } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { openMap } from "./support";

interface PlaceRequest {
  kind: "autocomplete" | "details";
  body: { input?: string; sessionToken?: string };
  token: string | null;
}

function json(value: unknown, status = 200) {
  return {
    status,
    contentType: "application/json",
    body: JSON.stringify(value),
  };
}

function suggestions(
  places: Array<{ id: string; main: string; secondary?: string }>,
) {
  return {
    suggestions: places.map((place) => ({
      placePrediction: {
        placeId: place.id,
        text: {
          text: place.secondary
            ? `${place.main}, ${place.secondary}`
            : place.main,
        },
        structuredFormat: {
          mainText: { text: place.main },
          secondaryText: place.secondary
            ? { text: place.secondary }
            : undefined,
        },
      },
    })),
  };
}

async function openSearchMap(page: Page): Promise<void> {
  await openMap(page);
  await expect(page.getByTestId("search-input")).toBeVisible();
}

async function stubPlaces(
  page: Page,
  requests: PlaceRequest[],
  respond: (route: Route, request: PlaceRequest) => Promise<void>,
): Promise<void> {
  await page.route("https://places.googleapis.com/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/v1/places:autocomplete") {
      const body = (request.postDataJSON() ?? {}) as PlaceRequest["body"];
      const entry: PlaceRequest = {
        kind: "autocomplete",
        body,
        token: body.sessionToken ?? null,
      };
      requests.push(entry);
      await respond(route, entry);
      return;
    }
    const entry: PlaceRequest = {
      kind: "details",
      body: {},
      token: url.searchParams.get("sessionToken"),
    };
    requests.push(entry);
    await respond(route, entry);
  });
}

test.describe("search", () => {
  test("resolves words, base32 and coordinates without Places", async ({
    page,
  }) => {
    const requests: PlaceRequest[] = [];
    await stubPlaces(page, requests, async (route) =>
      route.fulfill(json(suggestions([]))),
    );
    await openSearchMap(page);

    const cells = [
      { input: "default.jargon.ninja.patient", cell: "333854:274662" },
      { input: "1WTYV-9REM1-T", cell: "333854:274662" },
      {
        input: "9.0765, 7.3986",
        cell: cellIdFor({ lat: 9.0765, lng: 7.3986 }),
      },
    ];

    for (const { input, cell } of cells) {
      await page.getByTestId("search-input").fill(input);
      const local = page.getByTestId("search-result-cell");
      await expect(local).toBeVisible();
      await expect(local).toContainText(encodeCellAddress(cell).words.join("."));
      await page.getByTestId("search-input").press("Enter");
      await expect
        .poll(() => new URL(page.url()).pathname)
        .toBe(`/${encodeCellAddress(cell).words.join(".")}`);
      await expect(page.getByTestId("cell-address")).toHaveText(
        encodeCellAddress(cell).words.join("."),
      );
      await expect(page.getByTestId("search-input")).toBeFocused();
    }

    expect(requests).toEqual([]);
  });

  test("fast typing sends one request", async ({ page }) => {
    const requests: PlaceRequest[] = [];
    await stubPlaces(page, requests, async (route) =>
      route.fulfill(
        json(suggestions([{ id: "place-1", main: "London" }])),
      ),
    );
    await openSearchMap(page);

    const input = page.getByTestId("search-input");
    await input.click();
    await input.pressSequentially("London", { delay: 40 });
    await expect(page.getByTestId("search-result-place")).toBeVisible();
    await page.waitForTimeout(350);

    expect(requests).toHaveLength(1);
    expect(requests[0]?.body.input).toBe("London");
  });

  test("a stale response is ignored and its request is aborted", async ({
    page,
  }) => {
    const requests: PlaceRequest[] = [];
    await page.route("https://places.googleapis.com/**", async (route) => {
      const body = (route.request().postDataJSON() ?? {}) as {
        input?: string;
        sessionToken?: string;
      };
      requests.push({
        kind: "autocomplete",
        body,
        token: String(body.sessionToken),
      });
      if (body.input === "Lond") {
        await new Promise((resolve) => setTimeout(resolve, 700));
        await route.fulfill(
          json(suggestions([{ id: "old", main: "Stale place" }])),
        );
        return;
      }
      await route.fulfill(
        json(suggestions([{ id: "new", main: "London Eye" }])),
      );
    });
    await openSearchMap(page);
    const failed: string[] = [];
    page.on("requestfailed", (request) => failed.push(request.url()));

    const input = page.getByTestId("search-input");
    await input.fill("Lond");
    await page.waitForTimeout(320);
    await input.fill("London");
    await expect(page.getByText("London Eye")).toBeVisible();
    await expect(page.getByText("Stale place")).toHaveCount(0);
    await expect.poll(() => failed.length).toBeGreaterThan(0);
    await expect.poll(() => requests.length).toBe(2);
  });

  test("one session token spans a search and resets after choosing", async ({
    page,
  }) => {
    const requests: PlaceRequest[] = [];
    await stubPlaces(page, requests, async (route, entry) => {
      if (entry.kind === "details") {
        await route.fulfill(
          json({ location: { latitude: 6.5, longitude: 3.3 } }),
        );
        return;
      }
      await route.fulfill(
        json(suggestions([{ id: "place-1", main: "Lagos" }])),
      );
    });
    await openSearchMap(page);
    const input = page.getByTestId("search-input");

    await input.fill("Lago");
    await expect(page.getByTestId("search-result-place")).toBeVisible();
    await input.fill("Lagos");
    await page.waitForTimeout(350);
    await expect(page.getByTestId("search-result-place")).toBeVisible();

    const autocomplete = requests.filter(
      (request) => request.kind === "autocomplete",
    );
    expect(autocomplete.length).toBeGreaterThanOrEqual(2);
    const firstToken = autocomplete[0]?.token;
    expect(firstToken).toBeTruthy();
    for (const request of autocomplete) {
      expect(request.token).toBe(firstToken);
    }

    await page.getByTestId("search-result-place").click();
    await expect
      .poll(() => requests.filter((request) => request.kind === "details").length)
      .toBe(1);
    expect(
      requests.find((request) => request.kind === "details")?.token,
    ).toBe(firstToken);

    await input.fill("");
    await input.fill("Paris");
    await page.waitForTimeout(350);
    const latest = requests
      .filter((request) => request.kind === "autocomplete")
      .at(-1);
    expect(latest?.token).toBeTruthy();
    expect(latest?.token).not.toBe(firstToken);
  });

  test("renders idle, loading, results and empty states", async ({ page }) => {
    let mode: "slow" | "empty" = "slow";
    await page.route("https://places.googleapis.com/**", async (route) => {
      if (mode === "slow") {
        await new Promise((resolve) => setTimeout(resolve, 600));
        await route.fulfill(
          json(
            suggestions([
              { id: "a", main: "Lagos" },
              { id: "b", main: "Lagos Island" },
              { id: "c", main: "Lagos Lagoon" },
            ]),
          ),
        );
        return;
      }
      await route.fulfill(json(suggestions([])));
    });
    await openSearchMap(page);

    const search = page.getByTestId("search");
    await expect(search).toHaveAttribute("data-state", "idle");
    const input = page.getByTestId("search-input");
    await input.fill("Lagos");

    await expect(search).toHaveAttribute("data-state", "loading");
    await expect(page.getByTestId("search-loading")).toBeVisible();
    await expect(
      page.getByTestId("search-loading").locator('[data-slot="skeleton"]'),
    ).toHaveCount(3);

    await expect(search).toHaveAttribute("data-state", "results");
    const results = page.getByRole("option");
    await expect(results).toHaveCount(3);
    const delays = await page
      .getByTestId("search-result-place")
      .evaluateAll((items) =>
        items.map((item) =>
          Number.parseFloat(getComputedStyle(item).animationDelay),
        ),
      );
    expect(delays[0]).toBeLessThan(delays[1] ?? 0);
    expect(delays[1]).toBeLessThan(delays[2] ?? 0);

    mode = "empty";
    await input.fill("Nowhere at all");
    await expect(search).toHaveAttribute("data-state", "empty");
    await expect(page.getByTestId("search-empty")).toHaveText(
      "No places found.",
    );
  });

  test("shows an error with retry, then offline", async ({ page }) => {
    let fail = true;
    await page.route("https://places.googleapis.com/**", async (route) => {
      if (fail) {
        await route.fulfill(json({ error: { message: "down" } }, 500));
        return;
      }
      await route.fulfill(
        json(suggestions([{ id: "place-1", main: "Nairobi" }])),
      );
    });
    await openSearchMap(page);
    const search = page.getByTestId("search");
    const input = page.getByTestId("search-input");

    await input.fill("Nairobi");
    await expect(search).toHaveAttribute("data-state", "error");
    await expect(page.getByTestId("search-error")).toContainText(
      "Search is unavailable.",
    );

    fail = false;
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(search).toHaveAttribute("data-state", "results");
    await expect(page.getByText("Nairobi")).toBeVisible();

    await page.context().setOffline(true);
    await input.fill("Mombasa");
    await expect(search).toHaveAttribute("data-state", "offline");
    await expect(page.getByTestId("search-offline")).toContainText(
      "You are offline.",
    );
    await page.context().setOffline(false);
    await expect(search).toHaveAttribute("data-state", "offline");
  });

  test("arrows, Enter and Escape work and keep focus in the input", async ({
    page,
  }) => {
    const point = { lat: 6.6, lng: 3.5 };
    await stubPlaces(page, [], async (route, entry) => {
      if (entry.kind === "details") {
        await route.fulfill(
          json({
            location: { latitude: point.lat, longitude: point.lng },
          }),
        );
        return;
      }
      await route.fulfill(
        json(
          suggestions([
            { id: "a", main: "Lagos" },
            { id: "b", main: "Lagos Island" },
            { id: "c", main: "Lagos Lagoon" },
          ]),
        ),
      );
    });
    await openSearchMap(page);
    const input = page.getByTestId("search-input");

    await input.fill("Lagos");
    const options = page.getByRole("option");
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");

    await input.press("ArrowDown");
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
    await input.press("ArrowDown");
    await expect(options.nth(2)).toHaveAttribute("aria-selected", "true");
    await input.press("ArrowUp");
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
    await input.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(input).toBeFocused();

    await input.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await input.press("Enter");
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(input).toBeFocused();
    await expect
      .poll(async () => {
        const center = await page.evaluate(() => window.__map.getCenter());
        if (!center) return false;
        return (
          Math.abs(center.lat - point.lat) < 1e-4 &&
          Math.abs(center.lng - point.lng) < 1e-4
        );
      })
      .toBe(true);
    const expected = cellIdFor(point);
    await expect(page.getByTestId("cell-address")).toHaveText(
      encodeCellAddress(expected).words.join("."),
    );
  });
});
