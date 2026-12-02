import { describe, expect, it } from "vitest";
import { brand } from "./brand";
import { siteOrigin } from "./site-origin";

const FALLBACK = `https://${brand.domain}`;

describe("site origin", () => {
  it("falls back to the canonical domain when unset", () => {
    expect(siteOrigin(brand.domain, undefined)).toBe(FALLBACK);
    expect(siteOrigin(brand.domain, "")).toBe(FALLBACK);
    expect(siteOrigin(brand.domain, "   ")).toBe(FALLBACK);
  });

  it.each([
    "https://wherehood.com",
    "https://preview.example",
    "http://localhost:5173",
  ])("accepts %s", (value) => {
    expect(siteOrigin(brand.domain, value)).toBe(value);
  });

  it("strips a trailing slash", () => {
    expect(siteOrigin(brand.domain, "https://wherehood.com/")).toBe("https://wherehood.com");
  });

  it.each([
    "https://wherehood.com/map",
    "https://wherehood.com?x=1",
    "https://wherehood.com#top",
    "ftp://wherehood.com",
    "wherehood.com",
    "javascript:alert(1)",
  ])("falls back for %s", (value) => {
    expect(siteOrigin(brand.domain, value)).toBe(FALLBACK);
  });
});
