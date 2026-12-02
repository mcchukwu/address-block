import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brand } from "../app/brand";
import {
  DEVELOPERS_MAILTO_URL,
  EMBED_SNIPPET,
  INSTALL_TARGETS,
  SAMPLE_BASE32,
  SAMPLE_OUTPUT,
  SELF_HOSTED_ORIGIN,
} from "../app/developers/content";
import { REPOSITORY_URL, SPEC_URL } from "../app/landing/content";
import { encodeCellAddress } from "../spec/address-2";
import { cellCenterFor, cellIdFor } from "../spec/grid-2";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  expectTouchTargets,
  settleAnimations,
  stubGoogleMaps,
  stubPosition,
  useSystemTheme,
} from "./support";

const FIXTURE_ORIGIN = "http://127.0.0.1:5274";
const DEV_ORIGIN = "http://127.0.0.1:5273";

interface CapturedEvent {
  event: string;
  properties: { campaign?: string; surface: string };
}

declare global {
  interface Window {
    __developersEvents?: CapturedEvent[];
  }
}

async function captureEvents(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const events: CapturedEvent[] = [];
    window.__developersEvents = events;
    window.__measurement = {
      sink: (event, properties) => {
        events.push({ event, properties });
      },
    };
  });
}

function captured(page: Page): Promise<CapturedEvent[]> {
  return page.evaluate(() => window.__developersEvents ?? []);
}

async function openDevelopers(page: Page): Promise<void> {
  await page.goto("/developers");
  await expect(
    page.getByRole("heading", { level: 1, name: "Developers" }),
  ).toBeVisible();
}

test("the developers page is prerendered without the maps script", () => {
  const html = readFileSync(
    join(process.cwd(), "build/client/developers/index.html"),
    "utf8",
  );

  expect(html).toContain("Developers");
  expect(html).toContain("npm install address-block");
  expect(html).toContain("dart pub add address_block");
  expect(html).toContain("go get github.com/mcchukwu/address-block/spec");
  expect(html).not.toContain("maps.googleapis.com");
});

test("the page shows the install lines, self-hosted snippets and live example", async ({
  page,
}) => {
  await openDevelopers(page);

  for (const target of INSTALL_TARGETS) {
    await expect(
      page.getByTestId(`install-${target.id}`),
    ).toContainText(target.command);
    await expect(
      page.getByTestId(`install-${target.id}`).getByRole("link", {
        name: target.label,
      }),
    ).toHaveAttribute("href", target.url);
  }

  await expect(page.getByTestId("quick-start-snippet")).toContainText(
    "cellIdFor",
  );
  await expect(page.getByTestId("quick-start-output")).toHaveText(
    SAMPLE_OUTPUT,
  );

  const embed = page.getByTestId("embed-snippet");
  await expect(embed).toContainText(SELF_HOSTED_ORIGIN);
  await expect(embed).not.toContainText(brand.domain);
  await expect(embed).toContainText('data-target="#address"');
  await expect(embed).toContainText('data-container="#picker"');
  await expect(page.getByTestId("embed-event-snippet")).toContainText(
    "address-block:change",
  );
  await expect(page.locator("iframe")).toHaveCount(0);

  await expect(page.getByTestId("dev-contact")).toHaveAttribute(
    "href",
    DEVELOPERS_MAILTO_URL,
  );
});

test("every link on the developers page has a known destination", async ({
  page,
}) => {
  await openDevelopers(page);

  const links = await page.locator("main a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => ({
      href: anchor.getAttribute("href"),
      target: anchor.getAttribute("target"),
      rel: anchor.getAttribute("rel"),
    })),
  );
  const expected = new Set([
    "#install",
    SPEC_URL,
    REPOSITORY_URL,
    ...INSTALL_TARGETS.map((target) => target.url),
    DEVELOPERS_MAILTO_URL,
  ]);

  expect(new Set(links.map((link) => link.href))).toEqual(expected);

  for (const link of links) {
    if (link.href === null) {
      throw new Error("a developer link has no href");
    }
    if (link.href.startsWith("http")) {
      expect(new URL(link.href).protocol).toBe("https:");
      expect(link.target).toBe("_blank");
      expect(link.rel).toBe("noopener noreferrer");
    } else if (link.href.startsWith("#")) {
      await expect(page.locator(link.href)).toHaveCount(1);
    } else {
      expect(link.href.startsWith("mailto:")).toBe(true);
    }
  }
});

test.describe("copy", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("copies each install line and snippet", async ({ page }) => {
    await openDevelopers(page);

    for (const target of INSTALL_TARGETS) {
      await page.getByTestId(`copy-${target.id}`).click();
      await expect(page.getByTestId(`copy-${target.id}-status`)).toHaveText(
        "Copied",
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        target.command,
      );
    }

    await page.getByTestId("copy-embed-snippet").click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      EMBED_SNIPPET,
    );
  });
});

test("the cell explorer resolves real addresses from the grid", async ({
  page,
}) => {
  await openDevelopers(page);

  const words = page.getByTestId("cell-explorer-words");
  const base32 = page.getByTestId("cell-explorer-base32");
  await expect(words).toHaveText("default.jargon.ninja.patient");
  await expect(base32).toHaveText(SAMPLE_BASE32);

  const grid = page.getByTestId("cell-grid");
  await grid.focus();
  await page.keyboard.press("ArrowRight");
  await expect(words).toHaveText("default.jargon.ninja.pattern");
  await expect(base32).toHaveText("1WTYV9REM39");

  const animation = await words
    .locator(".address-word")
    .first()
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("address-word-resolve");

  const box = await grid.boundingBox();
  if (!box) throw new Error("cell grid has no box");
  await page.mouse.move(box.x + box.width * 0.08, box.y + box.height * 0.12);
  await expect(words).not.toHaveText("default.jargon.ninja.pattern");
});

test("the self-hosted embed snippet runs in the fixture", async ({ page }) => {
  await stubGoogleMaps(page);
  await stubPosition(page, null);
  await openDevelopers(page);

  const snippet = await page
    .getByTestId("embed-snippet")
    .locator("code")
    .evaluate((element) => element.textContent ?? "");
  const snippetAttributes = await page.evaluate((html) => {
    const document = new DOMParser().parseFromString(html, "text/html");
    const script = document.querySelector("script");
    return script
      ? {
          src: script.getAttribute("src"),
          target: script.getAttribute("data-target"),
          container: script.getAttribute("data-container"),
        }
      : null;
  }, snippet);
  expect(snippetAttributes).toEqual({
    src: `${SELF_HOSTED_ORIGIN}/embed.js`,
    target: "#address",
    container: "#picker",
  });
  const localSnippet = snippet.replaceAll(SELF_HOSTED_ORIGIN, DEV_ORIGIN);
  expect(localSnippet).toContain(`src="${DEV_ORIGIN}/embed.js"`);

  await page.goto(`${FIXTURE_ORIGIN}/embed-host.html`);
  const fixtureAttributes = await page
    .locator('script[src$="/embed.js"]')
    .evaluate((script) => ({
      src: script.getAttribute("src"),
      target: script.getAttribute("data-target"),
      container: script.getAttribute("data-container"),
    }));
  expect(fixtureAttributes).toEqual({
    src: `${DEV_ORIGIN}/embed.js`,
    target: "#address",
    container: "#picker",
  });

  const picker = page.frameLocator("iframe[data-address-block-embed]");
  await expect(picker.getByTestId("map-host")).toBeVisible({
    timeout: 15_000,
  });
  await expect
    .poll(() =>
      picker
        .locator("body")
        .evaluate(() => typeof window.__map?.getCenter === "function"),
    )
    .toBe(true);

  const cell = cellIdFor({ lat: 6.6, lng: 3.5 });
  const point = cellCenterFor(cell);
  const words = encodeCellAddress(cell).words.join(".");
  await picker.locator("body").evaluate((_element, center) => {
    window.__map.clickAt(center.lat, center.lng);
  }, point);

  await expect(page.locator("#address")).toHaveValue(words);
});

test("Tell us what you need is a mailto that fires dev_interest", async ({
  page,
}) => {
  await captureEvents(page);
  await openDevelopers(page);

  const contact = page.getByTestId("dev-contact");
  await expect(contact).toHaveAttribute("href", DEVELOPERS_MAILTO_URL);

  await page.evaluate(() => {
    document.addEventListener(
      "click",
      (event) => {
        const element = event.target;
        if (
          element instanceof Element &&
          element.closest('a[href^="mailto:"]')
        ) {
          event.preventDefault();
        }
      },
      { capture: true, once: true },
    );
  });
  await contact.click();

  await expect
    .poll(
      async () =>
        (await captured(page)).filter(
          (entry) => entry.event === "dev_interest",
        ).length,
    )
    .toBe(1);
  const events = await captured(page);
  const interest = events.find(
    (entry) => entry.event === "dev_interest",
  );
  expect(interest?.properties).toEqual({ surface: "developers" });

  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test("the developers page is axe clean in both themes", async ({ page }) => {
  await useSystemTheme(page);

  await page.emulateMedia({ colorScheme: "light" });
  await openDevelopers(page);
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  await settleAnimations(page.getByTestId("developers"));
  await expectNoAxeViolations(page);

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await settleAnimations(page.getByTestId("developers"));
  await expectNoAxeViolations(page);
});

test("the developers page fits every width and every target is touchable", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width, height });
    await openDevelopers(page);
    await expectNoHorizontalScroll(page);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await openDevelopers(page);
  await expectTouchTargets(page);
});

test("the landing page and footer point at the developers page", async ({
  page,
}) => {
  await page.goto("/");
  const guide = page.getByRole("link", { name: "Developer guide" });
  await expect(guide).toHaveAttribute("href", "/developers");
  await expect(
    page.getByTestId("site-footer").getByRole("link", { name: "Developers" }),
  ).toHaveAttribute("href", "/developers");

  await guide.click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Developers" }),
  ).toBeVisible();
});

test("the developers page actions use the button style without arrows", async ({
  page,
}) => {
  await openDevelopers(page);

  for (const name of [
    "Install the packages",
    "Read the spec",
    "Source",
    "Tell us what you need",
  ]) {
    const links = page.getByRole("link", { name, exact: true });
    const icons = await links.evaluateAll((nodes) =>
      nodes.map((node) => node.querySelectorAll("svg").length),
    );
    expect(icons.length, name).toBeGreaterThan(0);
    expect(icons, name).toEqual(icons.map(() => 0));
  }
});

test("the hosted embed page is not linked or indexed", async ({ page }) => {
  for (const path of ["/", "/developers", "/privacy", "/terms"]) {
    await page.goto(path);
    await expect(page.locator('a[href="/embed"]')).toHaveCount(0);
  }

  await stubGoogleMaps(page);
  await stubPosition(page, null);
  await page.goto("/embed");
  await expect(page.getByTestId("map-host")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});
