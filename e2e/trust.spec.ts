import { expect, test } from "@playwright/test";
import { REPORT_ADDRESS_URL, STATUS_URL } from "../app/site-links";
import { PRIVACY_DATA_FLOWS } from "../app/trust/privacy-data-flows";
import { expectNoAxeViolations, openMap } from "./support";

test("the privacy page lists every data flow and is axe clean", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy" }),
  ).toBeVisible();

  const flows = page.getByTestId("privacy-data-flows").getByRole("listitem");
  await expect(flows).toHaveCount(PRIVACY_DATA_FLOWS.length);
  for (const [index, flow] of PRIVACY_DATA_FLOWS.entries()) {
    await expect(flows.nth(index)).toHaveText(flow);
  }

  await expectNoAxeViolations(page);
});

test("the terms page exists and is axe clean", async ({ page }) => {
  await page.goto("/terms");
  await expect(
    page.getByRole("heading", { level: 1, name: "Terms" }),
  ).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();

  await expectNoAxeViolations(page);
});

test("the footer links the trust pages, status and report address", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");

  await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    "/privacy",
  );
  await expect(footer.getByRole("link", { name: "Terms" })).toHaveAttribute(
    "href",
    "/terms",
  );
  await expect(footer.getByRole("link", { name: "Status" })).toHaveAttribute(
    "href",
    STATUS_URL,
  );
  await expect(
    footer.getByRole("link", { name: "Report an address" }),
  ).toHaveAttribute("href", REPORT_ADDRESS_URL);
});

test("the navigation footer links the trust pages, status and report address", async ({
  page,
}) => {
  await openMap(page);
  await page.getByTestId("nav-trigger").click();
  const navigation = page.getByTestId("navigation");
  await expect(navigation).toBeVisible();
  const footer = page.getByTestId("nav-footer");

  await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    "/privacy",
  );
  await expect(footer.getByRole("link", { name: "Terms" })).toHaveAttribute(
    "href",
    "/terms",
  );
  await expect(footer.getByRole("link", { name: "Status" })).toHaveAttribute(
    "href",
    STATUS_URL,
  );
  await expect(
    footer.getByRole("link", { name: "Report an address" }),
  ).toHaveAttribute("href", REPORT_ADDRESS_URL);

  await expectNoAxeViolations(page);
});

test("the navigation footer stacks links above the copyright on mobile and puts the copyright left on desktop", async ({
  page,
}) => {
  await openMap(page);
  await page.getByTestId("nav-trigger").click();

  const footer = page.getByTestId("nav-footer");
  const nav = footer.getByRole("navigation", { name: "Footer" });
  const copyright = footer.locator("p");
  const navBox = await nav.boundingBox();
  const copyrightBox = await copyright.boundingBox();

  if (navBox === null || copyrightBox === null) {
    throw new Error("footer element has no box");
  }

  if ((page.viewportSize()?.width ?? 0) >= 640) {
    expect(copyrightBox.x).toBeLessThan(navBox.x);
  } else {
    expect(navBox.y).toBeLessThan(copyrightBox.y);
  }
});

test("the more menu keeps only cell actions", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "More actions" }).click();
  const sheet = page.getByTestId("action-sheet");

  await expect(sheet.getByTestId("more-copy-link")).toBeVisible();
  await expect(sheet.getByTestId("more-copy-coordinates")).toBeVisible();
  await expect(sheet.getByTestId("more-copy-short-code")).toBeVisible();
  await expect(sheet.getByTestId("more-qr")).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Privacy" })).toHaveCount(0);
  await expect(sheet.getByRole("link", { name: "Terms" })).toHaveCount(0);
  await expect(sheet.getByRole("link", { name: "Status" })).toHaveCount(0);
  await expect(
    sheet.getByRole("link", { name: "Report an address" }),
  ).toHaveCount(0);

  await expectNoAxeViolations(page);
});
