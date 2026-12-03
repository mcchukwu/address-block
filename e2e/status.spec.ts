import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CONTACT_URL,
  REPORT_ADDRESS_URL,
  REPOSITORY_URL,
  SPEC_URL,
  STATUS_URL,
} from "../app/site-links";
import { PROVIDERS } from "../app/status/content";
import { expectNoAxeViolations, expectNoHorizontalScroll } from "./support";

test("the status page is prerendered with its content", () => {
  const html = readFileSync(
    join(process.cwd(), "build/client/status/index.html"),
    "utf8",
  );

  expect(html).toContain("Status");
  expect(html).toContain("Map and place search");
  expect(html).toContain("No incidents reported");
  expect(html).toContain("Google Cloud status");
  expect(html).not.toContain("maps.googleapis.com");
});

test("the status page shows the services and incidents", async ({ page }) => {
  await page.goto("/status");

  await expect(
    page.getByRole("heading", { level: 1, name: "Status" }),
  ).toBeVisible();
  await expect(page.getByTestId("status-overall")).toContainText(
    "All hosted services are working",
  );
  await expect(page.getByTestId("status-service-website")).toContainText(
    "Website and shared links",
  );
  await expect(page.getByTestId("status-service-map")).toContainText(
    "Map and place search",
  );
  await expect(page.getByTestId("status-service-links")).toContainText(
    "Shared links and previews",
  );
  await expect(page.getByTestId("status-incidents")).toContainText(
    "No incidents reported.",
  );
  await expect(page.getByTestId("status-providers")).toContainText(
    "Vercel status",
  );
  await expect(page.getByTestId("status-providers")).toContainText(
    "Google Cloud status",
  );

  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
});

test("the status page links resolve and external links are safe", async ({
  page,
  request,
}) => {
  await page.goto("/status");

  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => ({
      href: anchor.getAttribute("href") ?? "",
      target: anchor.getAttribute("target"),
      rel: anchor.getAttribute("rel"),
    })),
  );
  const hrefs = links.map((link) => link.href);

  expect(hrefs).not.toContain("");
  expect(hrefs).not.toContain("#");
  for (const href of ["/", "/map", "/privacy", "/terms", "/developers"]) {
    expect(hrefs).toContain(href);
  }
  for (const href of [
    STATUS_URL,
    SPEC_URL,
    REPOSITORY_URL,
    CONTACT_URL,
    ...PROVIDERS.map((provider) => provider.statusUrl),
  ]) {
    expect(hrefs).toContain(href);
  }
  expect(hrefs).toContain(REPORT_ADDRESS_URL);

  for (const link of links) {
    if (link.target === "_blank") {
      expect(link.rel).toContain("noopener");
      expect(link.rel).toContain("noreferrer");
    }
  }

  const internal = [...new Set(hrefs.filter((href) => href.startsWith("/")))];
  for (const href of internal) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }

  for (const href of hrefs.filter((href) => href.startsWith("mailto:"))) {
    expect(href).toMatch(/^mailto:[^@\s]+@[^?\s]+/);
  }
});
