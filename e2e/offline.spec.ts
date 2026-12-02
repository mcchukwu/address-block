import { expect, test, type Page } from "@playwright/test";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";
import { stubGoogleMaps } from "./support";

const PRODUCTION = "http://127.0.0.1:4273";
const WORDS = encodeCellAddress(cellIdFor({ lat: 6.6, lng: 3.5 })).words.join(
  ".",
);

async function waitForControl(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
}

test.describe("offline", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("the production build is installable", async ({ page }) => {
    await page.goto(`${PRODUCTION}/`);
    await expect(page.getByTestId("landing")).toBeVisible();
    await waitForControl(page);

    const manifest = await page.evaluate(async () => {
      const href = document
        .querySelector('link[rel="manifest"]')
        ?.getAttribute("href");
      if (!href) {
        throw new Error("No manifest link");
      }
      const response = await fetch(href);
      return {
        href,
        body: (await response.json()) as {
          start_url?: string;
          icons?: Array<{ sizes?: string; type?: string }>;
        },
      };
    });

    expect(manifest.href).toBe("/manifest.webmanifest");
    expect(manifest.body.start_url).toBe("/map");
    expect(manifest.body.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", type: "image/png" }),
        expect.objectContaining({ sizes: "512x512", type: "image/png" }),
      ]),
    );

    const session = await page.context().newCDPSession(page);
    const { installabilityErrors } =
      await session.send("Page.getInstallabilityErrors");
    expect(
      installabilityErrors,
      installabilityErrors
        .map(
          (error) =>
            `${error.errorId} ${error.errorArguments
              .map((argument) => `${argument.name}=${argument.value}`)
              .join(" ")}`,
        )
        .join("\n"),
    ).toEqual([]);
  });

  test("a shared address opened under the worker renders only the map", async ({
    page,
  }) => {
    await stubGoogleMaps(page);
    await page.goto(`${PRODUCTION}/`);
    await waitForControl(page);

    const response = await page.goto(`${PRODUCTION}/${WORDS}`);
    expect(response?.fromServiceWorker()).toBe(true);
    await expect(page.getByTestId("map-host")).toBeVisible();
    await expect(page.getByTestId("cell-address")).toHaveText(WORDS);
    await expect(page.getByTestId("landing")).toHaveCount(0);
  });

  test("offline reload opens the shell and decodes an address URL", async ({
    page,
    context,
  }) => {
    await page.goto(`${PRODUCTION}/${WORDS}`);
    await expect(page.getByTestId("cell-address")).toHaveText(WORDS);
    await waitForControl(page);

    await context.setOffline(true);
    await page.reload();

    await expect(page.getByTestId("cell-address")).toHaveText(WORDS);
    await expect(page.getByTestId("landing")).toHaveCount(0);
    await expect(page.getByTestId("address-hint")).toHaveCount(0);
    await page.getByTestId("copy-address").click();
    await expect(page.getByTestId("copy-status")).toHaveText(
      "Address copied.",
    );
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      WORDS,
    );
  });
});
