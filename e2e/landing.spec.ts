import { expect, test, type Page } from "@playwright/test";
import { brand } from "../app/brand";
import { PROOF_POINTS } from "../app/landing/content";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  stubGoogleMaps,
  stubPosition,
} from "./support";

const PRODUCTION = "http://127.0.0.1:4273";
const HERO = "Every 3 metres of Earth has a name.";
const SAMPLE = "default.jargon.ninja.patient";
const STORE_KEY = "address-block:store";

function pathname(page: Page): string {
  return new URL(page.url()).pathname;
}

function trackGoogleRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (/(^|\.)(?:googleapis\.com|gstatic\.com|google\.com)$/.test(host)) {
      requests.push(request.url());
    }
  });
  return requests;
}

test("the landing page never requests Google domains", async ({ page }) => {
  const googleRequests = trackGoogleRequests(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: HERO }),
  ).toBeVisible();
  await page.waitForTimeout(500);

  expect(googleRequests).toEqual([]);
  await expect(page.getByTestId("map-host")).toHaveCount(0);
});

test("the home document is prerendered without the maps script", async ({
  request,
}) => {
  const response = await request.get(`${PRODUCTION}/`);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/html");

  const html = await response.text();
  expect(html).toContain(HERO);
  expect(html).not.toContain("maps.googleapis.com");
  expect(html.match(/<title>/g)).toHaveLength(1);
});

test("the landing page uses its own title and description", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(
    `${brand.name}: four words for every 3 metres`,
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Get four short words for your exact spot. Send the link and it opens the exact place. Free, no account, works offline.",
  );
});

test("the primary action opens the map", async ({ page }) => {
  await stubGoogleMaps(page);
  await stubPosition(page, null);
  await page.goto("/");
  const primary = page.getByRole("link", { name: "Find my four words" });
  await expect(primary).toHaveAttribute("href", "/map");

  await primary.click();
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect.poll(() => pathname(page)).toBe("/map");
  await expect(page.getByTestId("search-input")).toBeFocused();
});

test("the secondary action opens the sample address", async ({ page }) => {
  await stubGoogleMaps(page);
  await page.goto("/");
  const secondary = page.getByRole("link", { name: "Try an example" });
  await expect(secondary).toHaveAttribute("href", `/${SAMPLE}`);

  await secondary.click();
  await expect(page.getByTestId("map-host")).toBeVisible();
  await expect.poll(() => pathname(page)).toBe(`/${SAMPLE}`);
  await expect(page.getByTestId("cell-address")).toHaveText(SAMPLE);
});

test("a returning visitor sees the same primary action", async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 4,
        state: {
          settings: { theme: "dark" },
          selectedCell: "240476:124453",
          camera: {
            center: { lat: 6.5244, lng: 3.3792 },
            zoom: 20,
          },
          saved: [],
        },
      }),
    );
  }, STORE_KEY);
  await stubGoogleMaps(page);
  await page.goto("/");

  const primary = page.getByRole("link", { name: "Find my four words" });
  await expect(primary).toBeVisible();
  await expect(primary).toHaveAttribute("href", "/map");
  await expect(page.getByRole("link", { name: "Continue" })).toHaveCount(0);
  await primary.click();
  await expect(page.getByTestId("map-host")).toBeVisible();
});

test("the landing page has no horizontal overflow at three widths", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: HERO }),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);
    const contentOverflow = await page
      .getByTestId("landing")
      .evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(contentOverflow, `${width} px content overflow`).toBeLessThanOrEqual(
      1,
    );
  }
});

test("the landing page is axe clean", async ({ page }) => {
  await page.goto("/");
  await expectNoAxeViolations(page);
});

test("the proof marquee moves, drags and keeps moving after a select", async ({
  page,
}) => {
  await page.goto("/");
  const marquee = page.getByTestId("proof-marquee");
  const track = page.getByTestId("proof-track");
  const detail = page.getByTestId("proof-detail");
  await marquee.scrollIntoViewIfNeeded();
  await expect(marquee).toHaveCSS("overflow-x", "clip");
  await expect(marquee).toHaveCSS("overflow-y", "visible");

  async function translateX(): Promise<number> {
    return track.evaluate(
      (element) =>
        new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    );
  }

  const moving = await translateX();
  await page.waitForTimeout(400);
  expect(Math.abs((await translateX()) - moving)).toBeGreaterThan(1);

  const initialDetail = await detail.innerText();
  const box = await marquee.boundingBox();
  if (!box) throw new Error("proof marquee has no box");
  const startX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const beforeDrag = await translateX();
  await page.mouse.move(startX, centerY);
  await page.mouse.down();
  await page.mouse.move(startX + 280, centerY, { steps: 8 });
  await page.mouse.up();
  expect(Math.abs((await translateX()) - beforeDrag)).toBeGreaterThan(120);
  await expect.poll(() => detail.innerText()).not.toBe(initialDetail);

  const target = await page.evaluate(() => {
    const viewport = document
      .querySelector('[data-testid="proof-marquee"]')
      ?.getBoundingClientRect();
    if (!viewport) return null;
    const cards = document.querySelectorAll<HTMLElement>(
      '[data-testid="proof-marquee"] button[data-proof-index]',
    );
    let best: { index: number; x: number; y: number; width: number } | null =
      null;
    for (const card of cards) {
      const cardBox = card.getBoundingClientRect();
      const left = Math.max(cardBox.left, viewport.left + 1);
      const right = Math.min(cardBox.right, viewport.right - 1);
      const width = right - left;
      if (width > (best?.width ?? 0)) {
        best = {
          index: Number(card.dataset.proofIndex),
          x: (left + right) / 2,
          y: cardBox.top + cardBox.height / 2,
          width,
        };
      }
    }
    return best;
  });
  if (!target) throw new Error("no proof card is visible");

  const beforeClick = await translateX();
  await page.mouse.click(target.x, target.y);
  expect(
    await page
      .locator(`[data-proof-index="${target.index}"][data-selected="true"]`)
      .count(),
  ).toBe(2);
  expect(
    await page
      .locator(`[data-proof-index="${target.index}"].proof-card-glow`)
      .count(),
  ).toBe(2);
  await expect(detail).toContainText(PROOF_POINTS[target.index].detail);
  await page.waitForTimeout(300);
  expect(Math.abs((await translateX()) - beforeClick)).toBeGreaterThan(1);
});

test("the proof marquee rests under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const marquee = page.getByTestId("proof-marquee");
  const track = page.getByTestId("proof-track");
  await marquee.scrollIntoViewIfNeeded();

  async function translateX(): Promise<number> {
    return track.evaluate(
      (element) =>
        new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    );
  }

  const resting = await translateX();
  await page.waitForTimeout(400);
  expect(Math.abs((await translateX()) - resting)).toBeLessThanOrEqual(1);
});

test("the footer links privacy, terms, spec and source", async ({ page }) => {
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
  await expect(footer.getByRole("link", { name: "Spec" })).toHaveAttribute(
    "href",
    "https://github.com/mcchukwu/address-block/tree/main/spec",
  );
  await expect(footer.getByRole("link", { name: "Source" })).toHaveAttribute(
    "href",
    "https://github.com/mcchukwu/address-block",
  );
});

test("the footer shows the current year", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo")).toContainText(
    `${new Date().getFullYear()} ${brand.name}`,
  );
});

test("the brand lockup aligns with the map top bar", async ({ page }) => {
  await page.goto("/");
  const lockup = page.locator('[data-brand-lockup="lockup"]');
  await expect(lockup).toBeVisible();

  const [lockupBox, actionBox, sectionBox] = await Promise.all([
    lockup.boundingBox(),
    page.getByRole("link", { name: "Open the map" }).boundingBox(),
    page.locator("main section").first().boundingBox(),
  ]);
  if (!lockupBox || !actionBox || !sectionBox) {
    throw new Error("top bar has no box");
  }
  expect(lockupBox.height).toBeCloseTo(32, 0);
  expect(lockupBox.width).toBeGreaterThan(90);
  expect(lockupBox.x).toBeCloseTo(sectionBox.x, 0);
  expect(actionBox.x + actionBox.width).toBeCloseTo(
    sectionBox.x + sectionBox.width,
    0,
  );
  expect(lockupBox.y).toBeGreaterThanOrEqual(28);
  expect(
    Math.abs(
      lockupBox.y + lockupBox.height / 2 - (actionBox.y + actionBox.height / 2),
    ),
  ).toBeLessThanOrEqual(1);
});

test("the open map action lifts its arrow without underlining", async ({
  page,
}) => {
  await page.goto("/");
  const action = page.getByRole("link", { name: "Open the map" });
  await action.hover();
  const decoration = await action.evaluate(
    (element) => getComputedStyle(element).textDecorationLine,
  );
  expect(decoration).toBe("none");
  const arrow = action.locator("svg");
  await expect(arrow).toBeVisible();
});

test("the hero cell is a fidget that resolves a new address", async ({
  page,
}) => {
  await page.goto("/");
  const cells = page
    .getByRole("group", { name: "Try a cell" })
    .getByRole("button");
  await expect(cells).toHaveCount(9);
  await expect(cells.nth(4)).toHaveAttribute("aria-pressed", "true");

  const words = page.getByTestId("hero-words");
  const before = await words.innerText();
  await cells.nth(0).click();
  await expect(cells.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(cells.nth(4)).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => words.innerText()).not.toBe(before);

  const animation = await page
    .locator(".address-word")
    .first()
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("address-word-resolve");
});
