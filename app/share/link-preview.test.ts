import vectors from "../../spec/vectors-2.json";
import { brand } from "../brand";
import {
  CRAWLER_UA_SOURCE,
  isCrawler,
  previewOrApp,
} from "./link-preview";
import { HOME_TITLE } from "./site-meta";

const CRAWLERS = [
  "Twitterbot/1.0",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  "WhatsApp/2.23.20.0",
  "TelegramBot (like TwitterBot)",
  "Discordbot/2.0",
  "LinkedInBot/1.0",
  "Googlebot/2.1 (+http://www.google.com/bot.html)",
  "bingbot/2.0",
  "Applebot/0.1",
  "Pinterestbot/1.0",
  "Embedly/0.2",
  "Iframely/1.3",
] as const;

const BROWSER =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const ORIGIN = `https://${brand.domain}`;

function requestFor(code: string, userAgent: string = CRAWLERS[0]): Request {
  return new Request(`${ORIGIN}/${code}`, {
    headers: { "user-agent": userAgent },
  });
}

function appShell(): Response {
  return new Response("app shell", {
    status: 200,
    headers: { "content-type": "text/html" },
  });
}

function expectTags(html: string, words: string): void {
  expect(html).toContain(`<title>${words} · ${brand.name}</title>`);
  expect(html).toContain(`<meta property="og:title" content="${words}" />`);
  expect(html).toContain(
    `<meta property="og:site_name" content="${brand.name}" />`,
  );
  expect(html).toContain('<meta property="og:type" content="website" />');
  expect(html).toContain(`<meta property="og:url" content="${ORIGIN}/${words}" />`);
  expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/${words}" />`);
  expect(html).toContain(
    `<meta property="og:image" content="${ORIGIN}/og-image/${words}.png" />`,
  );
  expect(html).toContain('<meta property="og:image:width" content="1200" />');
  expect(html).toContain('<meta property="og:image:height" content="630" />');
  expect(html).toContain(
    '<meta name="twitter:card" content="summary_large_image" />',
  );
  expect(html).toContain(
    `<meta name="twitter:title" content="${words} · ${brand.name}" />`,
  );
  expect(html).toContain(
    `<meta name="twitter:image" content="${ORIGIN}/og-image/${words}.png" />`,
  );
  expect(html).toContain(brand.tagline);
}

describe("link preview middleware", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SITE_ORIGIN", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the configured origin for preview tags", async () => {
    vi.stubEnv("VITE_SITE_ORIGIN", "https://preview.example");

    const address = await previewOrApp(
      requestFor("default.jargon.ninja.patient"),
      appShell,
    ).text();
    expect(address).toContain(
      'content="https://preview.example/default.jargon.ninja.patient"',
    );
    expect(address).toContain(
      'content="https://preview.example/og-image/default.jargon.ninja.patient.png"',
    );

    const home = await previewOrApp(requestFor(""), appShell).text();
    expect(home).toContain('content="https://preview.example/"');
    expect(home).toContain(
      'content="https://preview.example/og-image.png"',
    );
  });

  it.each(vectors.vectors)(
    "writes the tags for the $label vector from its words",
    async ({ words }) => {
      const code = words.join(".");
      const response = previewOrApp(requestFor(code), appShell);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/html");
      expectTags(await response.text(), code);
    },
  );

  it.each(vectors.vectors)(
    "writes the same tags for the $label vector from its short code",
    async ({ base32, words }) => {
      const response = previewOrApp(requestFor(base32), appShell);

      expect(response.status).toBe(200);
      expectTags(await response.text(), words.join("."));
    },
  );

  it("canonicalises mixed case words and formatted short codes", async () => {
    const mixed = previewOrApp(
      requestFor("Default.Jargon.NINJA.patient"),
      appShell,
    );
    const formatted = previewOrApp(
      requestFor("1WTYV-9REM1-T"),
      appShell,
    );

    expect(mixed.status).toBe(200);
    expect(formatted.status).toBe(200);
    expectTags(await mixed.text(), "default.jargon.ninja.patient");
    expectTags(await formatted.text(), "default.jargon.ninja.patient");
  });

  it("sends tags to every crawler user agent", async () => {
    for (const userAgent of CRAWLERS) {
      expect(isCrawler(userAgent), userAgent).toBe(true);
      expect(new RegExp(CRAWLER_UA_SOURCE).test(userAgent), userAgent).toBe(
        true,
      );
      const response = previewOrApp(
        requestFor("default.jargon.ninja.patient", userAgent),
        appShell,
      );
      expect(response.status, userAgent).toBe(200);
      expect(await response.text(), userAgent).toContain(
        "default.jargon.ninja.patient",
      );
    }
  });

  it("sends a normal agent the app shell", async () => {
    expect(isCrawler(BROWSER)).toBe(false);
    expect(new RegExp(CRAWLER_UA_SOURCE).test(BROWSER)).toBe(false);
    const response = previewOrApp(
      requestFor("default.jargon.ninja.patient", BROWSER),
      appShell,
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("app shell");
  });

  it("writes the home card tags for a crawler", async () => {
    const response = previewOrApp(requestFor(""), appShell);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(html).toContain(`<title>${HOME_TITLE}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${HOME_TITLE}" />`);
    expect(html).toContain(
      `<meta property="og:url" content="${ORIGIN}/" />`,
    );
    expect(html).toContain(
      `<meta property="og:image" content="${ORIGIN}/og-image.png" />`,
    );
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toContain(
      '<meta name="twitter:card" content="summary_large_image" />',
    );
    expect(html).toContain(
      `<meta name="twitter:image" content="${ORIGIN}/og-image.png" />`,
    );
  });

  it("leaves the home page to a browser", async () => {
    const response = previewOrApp(requestFor("", BROWSER), appShell);

    expect(await response.text()).toBe("app shell");
  });

  it("leaves invalid and non-address paths to the app", async () => {
    for (const path of ["not-a-code", "one.two.three", "assets/map.js"]) {
      const response = previewOrApp(requestFor(path), appShell);
      expect(await response.text(), path).toBe("app shell");
    }
  });

  it("never echoes the raw code into the markup", async () => {
    const response = previewOrApp(
      requestFor("<script>alert(1)</script>"),
      appShell,
    );

    expect(await response.text()).not.toContain("script");
  });

  it("snapshots the title and OG tags on any host", async () => {
    const response = previewOrApp(
      new Request("https://preview.example/default.jargon.ninja.patient", {
        headers: { "user-agent": CRAWLERS[0] },
      }),
      appShell,
    );
    const html = await response.text();
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const og = [
      ...html.matchAll(
        /<meta property="og:([^"]+)" content="([^"]*)" \/>/g,
      ),
    ].map(([, name, content]) => `${name}: ${content}`);

    expect({ title, og }).toMatchInlineSnapshot(`
      {
        "og": [
          "type: website",
          "site_name: Wherehood",
          "title: default.jargon.ninja.patient",
          "description: default.jargon.ninja.patient. Four words for every 3 m cell on Earth.",
          "url: https://wherehood.com/default.jargon.ninja.patient",
          "image: https://wherehood.com/og-image/default.jargon.ninja.patient.png",
          "image:width: 1200",
          "image:height: 630",
          "image:alt: Wherehood card",
        ],
        "title": "default.jargon.ninja.patient · Wherehood",
      }
    `);
  });
});
