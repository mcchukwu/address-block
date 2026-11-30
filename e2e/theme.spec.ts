import { expect, test } from "@playwright/test";
import { stubGoogleMaps } from "./support";

declare global {
  interface Window {
    __themeAtFirstFrame?: string;
  }
}

test("starts on the dark theme by default", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme,
    ),
  ).toBe("dark");

  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("falls back to the dark theme when storage is unavailable", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("storage blocked");
    };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("uses a stored theme and ignores accent customisation", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("address-block:theme", "dark");
    localStorage.setItem(
      "address-block:store",
      JSON.stringify({
        version: 1,
        state: {
          settings: { theme: "dark", accent: "violet" },
          selectedCell: null,
          camera: null,
        },
      }),
    );
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBeUndefined();
});

test("the theme setting switches light, dark and system", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/map");
  await expect(page.getByTestId("map-host")).toBeVisible();

  async function openThemeSettings(): Promise<void> {
    await page.getByTestId("nav-trigger").click();
    await expect(page.getByTestId("navigation")).toBeVisible();
    await page.getByTestId("settings-trigger").click();
    await expect(page.getByTestId("settings-panel")).toBeVisible();
  }

  await openThemeSettings();
  const group = page.getByRole("group", { name: "Theme" });
  await expect(group).toBeVisible();
  await group.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect(group.getByRole("button", { name: "Dark" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await openThemeSettings();
  await page.getByRole("group", { name: "Theme" })
    .getByRole("button", { name: "Light" })
    .click();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);

  await page.getByRole("group", { name: "Theme" })
    .getByRole("button", { name: "System" })
    .click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});

test("applies a stored theme before the first paint", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem(
      "address-block:store",
      JSON.stringify({
        version: 4,
        state: {
          settings: { theme: "dark" },
          selectedCell: null,
          camera: null,
        },
      }),
    );
    window.__themeAtFirstFrame = "unset";
    requestAnimationFrame(() => {
      window.__themeAtFirstFrame = document.documentElement.classList.contains(
        "dark",
      )
        ? "dark"
        : "light";
    });
  });
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => window.__themeAtFirstFrame))
    .toBe("dark");
});

test("applies the dark default before the first paint", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    window.__themeAtFirstFrame = "unset";
    requestAnimationFrame(() => {
      window.__themeAtFirstFrame = document.documentElement.classList.contains(
        "dark",
      )
        ? "dark"
        : "light";
    });
  });
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => window.__themeAtFirstFrame))
    .toBe("dark");
});
