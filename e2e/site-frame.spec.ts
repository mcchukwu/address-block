import { expect, test, type Locator, type Page } from "@playwright/test";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function box(locator: Locator): Promise<Box> {
  const value = await locator.boundingBox();
  if (value === null) throw new Error("element has no box");
  return value;
}

async function frameAt(
  page: Page,
  path: string,
): Promise<{
  logo: Box;
  open: Box;
  footer: Box;
  heading: Box;
}> {
  await page.goto(path);
  const header = page.getByTestId("site-header");
  const open = header.getByRole("link", { name: "Open the map" });
  await expect(open).toBeVisible();
  await expect(
    header.locator('[data-testid="open-map-arrow"]'),
  ).toBeVisible();
  await expect(page.getByTestId("site-footer")).toBeVisible();

  return {
    logo: await box(page.getByTestId("site-logo")),
    open: await box(open),
    footer: await box(page.getByTestId("site-footer")),
    heading: await box(page.getByTestId("page-heading")),
  };
}

test.describe("site frame", () => {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    test(`the header, footer and text share one frame at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });

      const frames = [];
      for (const path of ["/", "/privacy", "/terms"]) {
        frames.push(await frameAt(page, path));
      }

      for (const frame of frames.slice(1)) {
        expect(frame.logo.x).toBe(frames[0].logo.x);
        expect(frame.logo.y).toBe(frames[0].logo.y);
        expect(frame.open.x).toBe(frames[0].open.x);
        expect(frame.open.y).toBe(frames[0].open.y);
        expect(frame.footer.x).toBe(frames[0].footer.x);
        expect(frame.footer.width).toBe(frames[0].footer.width);
      }

      for (const frame of frames) {
        expect(frame.heading.x).toBe(frame.logo.x);
      }
    });
  }

  test("the site frame keeps the body margin at 320 px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/terms");

    const logo = await box(page.getByTestId("site-logo"));
    const footer = await box(page.getByTestId("site-footer"));
    const heading = await box(page.getByTestId("page-heading"));

    expect(logo.x).toBe(16);
    expect(heading.x).toBe(16);
    expect(footer.x).toBe(16);
    expect(footer.x + footer.width).toBe(304);
  });

  test("the footer is identical on the landing and trust pages", async ({
    page,
  }) => {
    const footers: string[][] = [];
    for (const path of ["/", "/privacy", "/terms"]) {
      await page.goto(path);
      footers.push(
        await page
          .getByTestId("site-footer")
          .getByRole("link")
          .evaluateAll((links) => links.map((link) => link.textContent ?? "")),
      );
    }

    expect(footers[1]).toEqual(footers[0]);
    expect(footers[2]).toEqual(footers[0]);
  });
});
