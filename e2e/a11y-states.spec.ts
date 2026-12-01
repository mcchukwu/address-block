import { expect, test, type Page, type Route } from "@playwright/test";
import {
  expectNoAxeViolations,
  openMap,
  settleAnimations,
  useSystemTheme,
} from "./support";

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

async function openSurface(
  page: Page,
  trigger: "saved-trigger" | "settings-trigger",
): Promise<void> {
  const testId = trigger === "saved-trigger" ? "saved-panel" : "settings-panel";
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  await page.getByTestId(trigger).click();
  const panel = page.getByTestId(testId);
  await expect(panel).toBeVisible();
  await settleAnimations(panel);
}

test.describe("axe on app states", () => {
  test("map, address, navigation, saved and settings", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await useSystemTheme(page);
    await page.emulateMedia({ colorScheme: "light" });
    await openMap(page);
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    await expectNoAxeViolations(page);

    await selectCentre(page);
    await expect(page.getByTestId("cell-address")).toBeVisible();
    await settleAnimations(page.getByTestId("address-panel"));
    await expectNoAxeViolations(page);

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expectNoAxeViolations(page);

    await page.getByTestId("nav-trigger").click();
    await page.getByTestId("settings-trigger").click();
    const darkSettings = page.getByTestId("settings-panel");
    await expect(darkSettings).toBeVisible();
    await settleAnimations(darkSettings);
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(darkSettings).toBeHidden();
    await page.emulateMedia({ colorScheme: "light" });

    await page.getByTestId("nav-trigger").click();
    const navigation = page.getByTestId("navigation");
    await expect(navigation).toBeVisible();
    await settleAnimations(navigation);
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(navigation).toBeHidden();

    await openSurface(page, "saved-trigger");
    await expect(page.getByTestId("saved-empty")).toBeVisible();
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("saved-panel")).toBeHidden();

    await page.getByTestId("save-action").click();
    await openSurface(page, "saved-trigger");
    await expect(page.getByTestId("saved-item")).toHaveCount(1);
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: /^Rename / }).click();
    await expect(page.getByRole("textbox", { name: /^Name for / })).toBeVisible();
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("saved-panel")).toBeHidden();

    await openSurface(page, "settings-trigger");
    await expectNoAxeViolations(page);
  });

  test("search loading, results, empty, error and offline", async ({ page }) => {
    let mode: "slow" | "empty" | "error" = "slow";
    await page.route("https://places.googleapis.com/**", async (route: Route) => {
      if (mode === "slow") {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await route.fulfill(
          json(suggestions([{ id: "a", main: "Lagos" }])),
        );
        return;
      }
      if (mode === "empty") {
        await route.fulfill(json(suggestions([])));
        return;
      }
      await route.fulfill(json({ error: { message: "down" } }, 500));
    });
    await openMap(page);
    const input = page.getByTestId("search-input");

    await input.fill("Lagos");
    await expect(page.getByTestId("search-loading")).toBeVisible();
    await expectNoAxeViolations(page);

    await expect(page.getByRole("option").first()).toBeVisible();
    await settleAnimations(page.getByTestId("search"));
    await expectNoAxeViolations(page);

    mode = "empty";
    await input.fill("Nowhere at all");
    await expect(page.getByTestId("search-empty")).toBeVisible();
    await settleAnimations(page.getByTestId("search"));
    await expectNoAxeViolations(page);

    mode = "error";
    await input.fill("Nairobi");
    await expect(page.getByTestId("search-error")).toBeVisible();
    await settleAnimations(page.getByTestId("search"));
    await expectNoAxeViolations(page);

    await page.context().setOffline(true);
    await input.fill("Mombasa");
    await expect(page.getByTestId("search-offline")).toBeVisible();
    await settleAnimations(page.getByTestId("search"));
    await expectNoAxeViolations(page);
    await page.context().setOffline(false);
  });

  test("action sheets, menus and dialogs", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: undefined,
      });
    });
    await openMap(page);
    await selectCentre(page);

    async function close(name: string): Promise<void> {
      await page.keyboard.press("Escape");
      await expect(page.getByTestId(name)).toBeHidden();
    }

    await page.getByRole("button", { name: "Directions" }).click();
    await expect(page.getByTestId("action-sheet")).toBeVisible();
    await settleAnimations(page.getByTestId("action-sheet"));
    await expectNoAxeViolations(page);
    await close("action-sheet");

    await page.getByRole("button", { name: "Map type" }).click();
    await expect(page.getByTestId("action-sheet")).toBeVisible();
    await settleAnimations(page.getByTestId("action-sheet"));
    await expectNoAxeViolations(page);
    await close("action-sheet");

    await page.getByRole("button", { name: "Share" }).click();
    await expect(page.getByTestId("action-sheet")).toBeVisible();
    await settleAnimations(page.getByTestId("action-sheet"));
    await expectNoAxeViolations(page);
    await close("action-sheet");

    await page.getByRole("button", { name: "More actions" }).click();
    await expect(page.getByTestId("action-sheet")).toBeVisible();
    await settleAnimations(page.getByTestId("action-sheet"));
    await expectNoAxeViolations(page);
    await page.getByTestId("more-qr").click();
    const qr = page.getByTestId("qr-dialog");
    await expect(qr).toBeVisible();
    await settleAnimations(qr);
    await expectNoAxeViolations(page);
    await page.keyboard.press("Escape");
    await expect(qr).toBeHidden();
  });

  test("invalid address and map failure", async ({ page }) => {
    await openMap(page);
    await page.goto("/not-a-valid-address-code");
    await expect(page.getByTestId("address-hint")).toHaveText(
      "That cell address is not valid.",
    );
    await expectNoAxeViolations(page);

    await page.route("https://maps.googleapis.com/**", (route) =>
      route.abort("failed"),
    );
    await page.goto("/map");
    const alert = page.getByRole("alert").filter({ hasText: "Map unavailable" });
    await expect(alert).toBeVisible({ timeout: 15_000 });
    await settleAnimations(page.getByTestId("address-dock"));
    await expectNoAxeViolations(page);
  });
});
