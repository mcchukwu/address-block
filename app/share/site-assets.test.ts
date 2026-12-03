import { readFileSync } from "node:fs";
import { join } from "node:path";
import vectors from "../../spec/vectors-2.json";
import { brand } from "../brand";
import { homePreview } from "./site-meta";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const ORIGIN = `https://${brand.domain}`;
const PUBLIC_PATHS = [
  "/",
  "/map",
  "/status",
  "/privacy",
  "/terms",
  "/developers",
];
const ROBOTS = "public/robots.txt";
const SITEMAP = "public/sitemap.xml";
const HOME_IMAGE = "public/og-image.png";

function readAsset(path: string): Buffer {
  return readFileSync(join(process.cwd(), path));
}

function sitemapLocations(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc);
}

describe("robots.txt", () => {
  it("allows every crawler and points at the sitemap", () => {
    const robots = readAsset(ROBOTS).toString("utf8");

    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });
});

describe("sitemap", () => {
  it("lists only the public pages on the canonical domain", () => {
    const locations = sitemapLocations(readAsset(SITEMAP).toString("utf8"));
    const paths = locations.map((location) => new URL(location).pathname);

    expect(new Set(paths)).toEqual(new Set(PUBLIC_PATHS));
    for (const location of locations) {
      expect(new URL(location).origin).toBe(ORIGIN);
    }
  });

  it("lists no address URLs", () => {
    const xml = readAsset(SITEMAP).toString("utf8");

    for (const { words, base32 } of vectors.vectors) {
      expect(xml).not.toContain(words.join("."));
      expect(xml).not.toContain(base32);
    }
  });
});

describe("home og card", () => {
  it("is a 1200 by 630 PNG", () => {
    const image = readAsset(HOME_IMAGE);

    expect([...image.subarray(0, PNG_SIGNATURE.length)]).toEqual(
      PNG_SIGNATURE,
    );
    expect(image.readUInt32BE(16)).toBe(1200);
    expect(image.readUInt32BE(20)).toBe(630);
  });

  it("is announced by the home preview", () => {
    const preview = homePreview(ORIGIN);

    expect(preview.imageUrl).toBe(`${ORIGIN}/og-image.png`);
    expect(preview.imageAlt).toBe(`${brand.name} card`);
    expect(preview.canonicalUrl).toBe(`${ORIGIN}/`);
  });
});
