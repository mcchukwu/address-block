import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
