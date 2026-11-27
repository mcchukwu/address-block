import { expect, test } from "@playwright/test";
import { stubGoogleMaps } from "./support";

declare global {
  interface Window {
    __themeAtFirstFrame?: string;
  }
}

test("follows the system colour scheme by default", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme,
    ),
  ).toBe("dark");

  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme,
    ),
  ).toBe("light");
});

test("falls back to the system theme when storage is unavailable", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new Error("storage blocked");
    };
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
});

test("ignores stored theme and accent customisation", async ({ page }) => {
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
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  expect(
    await page.evaluate(() => document.documentElement.dataset.accent),
  ).toBeUndefined();
});

test("applies the system theme before the first paint", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "dark" });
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
