import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { openDesign } from "./support";

const OUTPUT = "shots";

test("write one screenshot per component and open state", async ({ page }) => {
  await mkdir(OUTPUT, { recursive: true });
  await openDesign(page);

  for (const kit of [
    "button",
    "input",
    "dialog",
    "drawer",
    "popover",
    "dropdown-menu",
    "tooltip",
    "sonner",
    "skeleton",
    "switch",
    "select",
    "slider",
    "presence",
  ]) {
    await page
      .locator(`[data-kit="${kit}"]`)
      .screenshot({ path: `${OUTPUT}/${kit}.png` });
  }

  const states: Array<{ name: string; open: () => Promise<void>; target: string }> =
    [
      {
        name: "dialog-open",
        open: async () => {
          await page.getByRole("button", { name: "Open dialog" }).click();
        },
        target: '[data-slot="dialog-content"]',
      },
      {
        name: "drawer-open",
        open: async () => {
          await page.getByRole("button", { name: "Open drawer" }).click();
        },
        target: '[data-slot="drawer-content"]',
      },
      {
        name: "popover-open",
        open: async () => {
          await page.getByRole("button", { name: "Open popover" }).click();
        },
        target: '[data-slot="popover-content"]',
      },
      {
        name: "menu-open",
        open: async () => {
          await page.getByRole("button", { name: "Open menu" }).click();
        },
        target: '[data-slot="dropdown-menu-content"]',
      },
      {
        name: "tooltip-open",
        open: async () => {
          await page.getByRole("button", { name: "Copy address" }).hover();
        },
        target: '[data-slot="tooltip-content"]',
      },
      {
        name: "select-open",
        open: async () => {
          await page.getByRole("combobox", { name: "Map type" }).click();
        },
        target: '[data-slot="select-content"]',
      },
      {
        name: "toast-success",
        open: async () => {
          await page.getByRole("button", { name: "Show success" }).click();
        },
        target: "[data-sonner-toast]",
      },
      {
        name: "presence-shown",
        open: async () => {
          await page.getByRole("button", { name: "Show presence" }).click();
        },
        target: '[data-kit="presence"]',
      },
    ];

  for (const state of states) {
    await state.open();
    await expect(page.locator(state.target)).toBeVisible();
    await page.locator(state.target).screenshot({
      path: `${OUTPUT}/${state.name}.png`,
    });
    await page.keyboard.press("Escape");
  }
});
