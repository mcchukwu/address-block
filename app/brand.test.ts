import { brand } from "./brand";

describe("brand", () => {
  it("stores the domain as a bare host", () => {
    expect(brand.domain).not.toContain("://");
    expect(brand.domain).not.toMatch(/\/$/);
    expect(new URL(`https://${brand.domain}`).host).toBe(brand.domain);
  });

  it("names the site Wherehood on its canonical domain", () => {
    expect(brand.name).toBe("Wherehood");
    expect(brand.domain).toBe("wherehood.com");
    expect(brand.tagline).toBe("Four words for every 3 m cell on Earth.");
  });
});
