import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import {
  expectNoAxeViolationsIn,
  openMap,
  settleAnimations,
} from "./support";

const STORE_KEY = "address-block:store";

interface SelectedCell {
  cell: string;
  words: string;
}

async function selectCentre(page: Page): Promise<SelectedCell> {
  const point = await page.evaluate(() => window.__map.getCenter());
  if (!point) throw new Error("no map center");
  const cell = cellIdFor(point);
  const words = encodeCellAddress(cell).words.join(".");
  await page.evaluate((next) => {
    window.__map.clickAt(next.lat, next.lng);
  }, point);
  await expect
    .poll(() => page.evaluate(() => window.__gridLog.selected !== null))
    .toBe(true);
  return { cell, words };
}

async function openSaved(page: Page) {
  await page.getByTestId("nav-trigger").click();
  await expect(page.getByTestId("navigation")).toBeVisible();
  await page.getByTestId("saved-trigger").click();
  const panel = page.getByTestId("saved-panel");
  await expect(panel).toBeVisible();
  await settleAnimations(panel);
  return panel;
}

async function waitForMap(page: Page): Promise<void> {
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          window.__gridLog?.grid !== null &&
          typeof window.__map?.getCenter === "function",
      ),
    )
    .toBe(true);
}

test("saves the selected cell and toggles it off", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);

  const toggle = page.getByTestId("save-action");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("status").filter({ hasText: "Saved to saved places." }),
  ).toBeVisible();
  await expect(page.getByTestId("saved-count")).toHaveCount(0);

  const panel = await openSaved(page);
  await expectNoAxeViolationsIn(page, '[data-testid="saved-panel"]');
  await expect(panel.getByTestId("saved-item")).toHaveCount(1);
  await expect(panel.getByTestId("saved-name")).toHaveText(selected.words);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("renames a saved place and keeps the name after reopening", async ({
  page,
}) => {
  await openMap(page);
  const selected = await selectCentre(page);
  await page.getByTestId("save-action").click();

  const panel = await openSaved(page);
  await panel
    .getByRole("button", { name: `Rename ${selected.words}` })
    .click();
  const field = panel.getByRole("textbox", {
    name: `Name for ${selected.words}`,
  });
  await field.fill("Home");
  await panel.getByRole("button", { name: "Save name" }).click();

  await expect(panel.getByTestId("saved-name")).toHaveText("Home");
  await expect(panel.getByRole("button", { name: "Rename Home" })).toBeVisible();

  const stored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? "{}").state.saved,
    STORE_KEY,
  );
  expect(stored).toEqual([{ cell: selected.cell, name: "Home" }]);

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  const reopened = await openSaved(page);
  await expect(reopened.getByTestId("saved-name")).toHaveText("Home");
});

test("removes a saved place", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);
  const toggle = page.getByTestId("save-action");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");

  const panel = await openSaved(page);
  await panel
    .getByRole("button", { name: `Remove ${selected.words}` })
    .click();

  await expect(panel.getByTestId("saved-item")).toHaveCount(0);
  await expect(panel.getByTestId("saved-empty")).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("saved places survive reload", async ({ page }) => {
  await openMap(page);
  const selected = await selectCentre(page);
  await page.getByTestId("save-action").click();

  await page.reload();
  await waitForMap(page);

  const toggle = page.getByTestId("save-action");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const panel = await openSaved(page);
  await expect(panel.getByTestId("saved-item")).toHaveCount(1);
  await expect(panel.getByTestId("saved-name")).toHaveText(selected.words);
});
