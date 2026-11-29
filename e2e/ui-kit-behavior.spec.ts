import { expect, test, type Locator } from "@playwright/test";
import { openDesign, stubGoogleMaps } from "./support";

async function durations(locator: Locator): Promise<string[]> {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return [
      ...style.transitionDuration.split(","),
      ...style.animationDuration.split(","),
    ].map((value) => value.trim());
  });
}

test("buttons and form controls respond to the keyboard", async ({ page }) => {
  await openDesign(page);

  const save = page.getByRole("button", { name: "Save" });
  await save.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("saved-count")).toHaveText("Saved 1 time");
  await page.keyboard.press("Space");
  await expect(page.getByTestId("saved-count")).toHaveText("Saved 2 times");

  const input = page.getByLabel("Cell name");
  await input.focus();
  await page.keyboard.type("alpha bravo");
  await expect(input).toHaveValue("alpha bravo");

  const grid = page.getByRole("switch", { name: "Grid" });
  await expect(grid).toHaveAttribute("aria-checked", "false");
  await grid.focus();
  await page.keyboard.press("Space");
  await expect(grid).toHaveAttribute("aria-checked", "true");

  const slider = page.getByRole("slider", { name: "Grid strength" });
  await expect(slider).toHaveAttribute("aria-valuenow", "40");
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", "41");

  const toastTrigger = page.getByRole("button", { name: "Show success" });
  await toastTrigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Cell saved")).toBeVisible();
});

test("overlays close with Escape and return focus", async ({ page }) => {
  await openDesign(page);

  const overlays: Array<{
    role: "button" | "combobox";
    trigger: string;
    overlay: () => Locator;
  }> = [
    {
      role: "button",
      trigger: "Open dialog",
      overlay: () => page.getByRole("dialog", { name: "Share this cell" }),
    },
    {
      role: "button",
      trigger: "Open drawer",
      overlay: () => page.getByRole("dialog", { name: "Saved places" }),
    },
    {
      role: "button",
      trigger: "Open popover",
      overlay: () => page.getByRole("dialog", { name: "Cell actions" }),
    },
    {
      role: "button",
      trigger: "Open menu",
      overlay: () => page.getByRole("menu"),
    },
    {
      role: "combobox",
      trigger: "Map type",
      overlay: () => page.getByRole("listbox"),
    },
  ];

  for (const item of overlays) {
    const trigger = page.getByRole(item.role, { name: item.trigger });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(item.overlay()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(item.overlay()).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test("tooltip opens on focus and keeps focus after Escape", async ({ page }) => {
  await openDesign(page);

  const trigger = page.getByRole("button", { name: "Copy address" });
  await trigger.focus();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("menu and select choose with the keyboard", async ({ page }) => {
  await openDesign(page);

  const menuTrigger = page.getByRole("button", { name: "Open menu" });
  await menuTrigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(
    page.getByRole("menuitem", { name: "Copy coordinates" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Copy link" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("menu-choice")).toHaveText("Link copied");
  await expect(menuTrigger).toBeFocused();

  const select = page.getByRole("combobox", { name: "Map type" });
  await select.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(page.getByRole("option", { name: "Map" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Satellite" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(select).toContainText("Satellite");
  await expect(select).toBeFocused();
});

test("drawer snaps between heights", async ({ page }) => {
  await openDesign(page);
  await page.getByRole("button", { name: "Open drawer" }).click();

  const drawer = page.locator('[data-slot="drawer-content"]');
  await expect(drawer).toBeVisible();
  const half = await drawer.boundingBox();
  expect(half?.y ?? 0).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Full height" }).click();
  await expect
    .poll(async () => (await drawer.boundingBox())?.y ?? 0)
    .toBeLessThan((half?.y ?? 0) - 20);
});

test("drawer headers align left on wide screens", async ({ page }) => {
  await openDesign(page);
  await page.getByRole("button", { name: "Open drawer" }).click();

  const header = page.locator('[data-slot="drawer-header"]');
  await expect(header).toBeVisible();
  expect(
    await header.evaluate((element) => getComputedStyle(element).textAlign),
  ).toBe("left");

  const title = page.locator('[data-slot="drawer-title"]');
  const firstAction = header
    .locator("xpath=following-sibling::*[1]")
    .getByRole("button")
    .first();
  await expect(firstAction).toBeVisible();
  const [titleBox, actionBox] = await Promise.all([
    title.boundingBox(),
    firstAction.boundingBox(),
  ]);
  if (!titleBox || !actionBox) throw new Error("missing drawer boxes");
  expect(titleBox.x).toBeCloseTo(actionBox.x, 0);
});

test("presence animates with motion by default", async ({ page }) => {
  await openDesign(page);
  await page.getByRole("button", { name: "Show presence" }).click();

  const presence = page.locator("[data-presence-item]");
  await expect(presence).toBeVisible();
  expect(
    await presence.evaluate(
      (element) => element.getAnimations({ subtree: true }).length,
    ),
  ).toBeGreaterThan(0);
});

test("reduced motion removes transitions and the presence animation", async ({
  page,
}) => {
  await openDesign(page);

  const save = page.getByRole("button", { name: "Save" });
  expect(await durations(save)).not.toEqual(["0s"]);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(async () => (await durations(save)).every((value) => value === "0s"))
    .toBe(true);

  await page.getByRole("button", { name: "Open dialog" }).click();
  const dialog = page.locator('[data-slot="dialog-content"]');
  await expect(dialog).toBeVisible();
  expect((await durations(dialog)).every((value) => value === "0s")).toBe(true);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Show presence" }).click();
  const presence = page.locator("[data-presence-item]");
  await expect(presence).toBeVisible();
  expect(
    await presence.evaluate(
      (element) => element.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
});

test("the design route is absent from the production build", async ({
  page,
}) => {
  await stubGoogleMaps(page);
  await page.goto("http://127.0.0.1:4273/design");
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "UI kit" }),
  ).toHaveCount(0);
});

test("hovering leaves the resting layout unmoved", async ({ page }) => {
  await openDesign(page);

  const layout = async () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("[data-kit]")).map(
        (section) => ({
          kit: section.dataset.kit,
          top: section.offsetTop,
          left: section.offsetLeft,
          width: section.offsetWidth,
          height: section.offsetHeight,
        }),
      ),
    );

  const before = await layout();
  const controls = page.locator(
    '[data-kit] button:not([disabled]), [data-kit] [data-slot="switch"]:not([data-disabled]), [data-kit] [data-slot="select-trigger"]:not([data-disabled]), [data-kit] [data-slot="slider"]:not([data-disabled]) [data-slot="slider-thumb"]',
  );
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await controls.nth(index).hover();
  }

  expect(await layout()).toEqual(before);
});
