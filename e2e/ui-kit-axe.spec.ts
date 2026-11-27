import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolationsIn, openDesign } from "./support";

const KITS = [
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
] as const;

interface OpenState {
  open: (page: Page) => Promise<void>;
  selector: string;
}

const OPEN_STATES: Partial<Record<(typeof KITS)[number], OpenState>> = {
  dialog: {
    open: async (page) => {
      await page.getByRole("button", { name: "Open dialog" }).click();
    },
    selector: '[data-slot="dialog-content"]',
  },
  drawer: {
    open: async (page) => {
      await page.getByRole("button", { name: "Open drawer" }).click();
    },
    selector: '[data-slot="drawer-content"]',
  },
  popover: {
    open: async (page) => {
      await page.getByRole("button", { name: "Open popover" }).click();
    },
    selector: '[data-slot="popover-content"]',
  },
  "dropdown-menu": {
    open: async (page) => {
      await page.getByRole("button", { name: "Open menu" }).click();
    },
    selector: '[data-slot="dropdown-menu-content"]',
  },
  tooltip: {
    open: async (page) => {
      await page.getByRole("button", { name: "Copy address" }).hover();
    },
    selector: '[data-slot="tooltip-content"]',
  },
  sonner: {
    open: async (page) => {
      await page.getByRole("button", { name: "Show success" }).click();
      await expect(page.locator("[data-sonner-toast]")).toHaveCSS(
        "opacity",
        "1",
      );
    },
    selector: "[data-sonner-toast]",
  },
  select: {
    open: async (page) => {
      await page.getByRole("combobox", { name: "Map type" }).click();
    },
    selector: '[data-slot="select-content"]',
  },
};

for (const kit of KITS) {
  test(`axe clean: ${kit}`, async ({ page }) => {
    await openDesign(page);
    await expectNoAxeViolationsIn(page, `[data-kit="${kit}"]`);

    const state = OPEN_STATES[kit];
    if (!state) {
      return;
    }

    await state.open(page);
    await expect(page.locator(state.selector)).toBeVisible();
    await expectNoAxeViolationsIn(page, state.selector);
  });
}
