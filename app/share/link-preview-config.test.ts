import { readFileSync } from "node:fs";
import { join } from "node:path";
import middleware, { config as middlewareConfig } from "../../middleware";
import vectors from "../../spec/vectors-2.json";

interface Rewrite {
  source: string;
  destination: string;
}

const config = JSON.parse(
  readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
) as { rewrites: Rewrite[] };

const ORIGIN = "https://example.com";
const WORDS = "default.jargon.ninja.patient";
const BROWSER =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

describe("link preview routing", () => {
  it("runs the middleware on address paths before the app shell", () => {
    const matcher = new RegExp(`^${middlewareConfig.matcher}$`);

    for (const { words, base32 } of vectors.vectors) {
      expect(matcher.test(`/${words.join(".")}`), words.join(".")).toBe(true);
      expect(matcher.test(`/${base32}`), base32).toBe(true);
    }
    for (const path of ["/assets/map.js", "/og-image.png", "/favicon.ico"]) {
      expect(matcher.test(path), path).toBe(false);
    }
    expect(typeof middleware).toBe("function");
  });

  it("answers a crawler with tags and lets a browser continue to the app", async () => {
    const crawler = middleware(
      new Request(`${ORIGIN}/${WORDS}`, {
        headers: { "user-agent": "Twitterbot/1.0" },
      }),
    );
    const browser = middleware(
      new Request(`${ORIGIN}/${WORDS}`, {
        headers: { "user-agent": BROWSER },
      }),
    );

    expect(crawler.status).toBe(200);
    expect(await crawler.text()).toContain(WORDS);
    expect(browser.status).toBe(200);
    expect(browser.headers.get("x-middleware-next")).toBe("1");
    expect(await browser.text()).toBe("");
  });

  it("keeps the app shell rewrite for people", () => {
    expect(config.rewrites).toContainEqual({
      source: "/(.*)",
      destination: "/__spa-fallback.html",
    });
  });
});
