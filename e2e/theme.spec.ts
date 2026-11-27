import { expect, test } from "@playwright/test";
import { THEME_STORAGE_KEY } from "../app/theme";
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

test("a stored theme wins over the system", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(
    (key) => localStorage.setItem(key, "dark"),
    THEME_STORAGE_KEY,
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(
    (key) => localStorage.setItem(key, "light"),
    THEME_STORAGE_KEY,
  );
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});

test("applies the stored theme before the first paint on reload", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.goto("/");
  await page.evaluate(
    (key) => localStorage.setItem(key, "dark"),
    THEME_STORAGE_KEY,
  );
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
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => window.__themeAtFirstFrame))
    .toBe("dark");
});
