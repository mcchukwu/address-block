import { brand } from "./brand";

describe("brand", () => {
  it("stores the domain as a bare host", () => {
    expect(brand.domain).not.toContain("://");
    expect(brand.domain).not.toMatch(/\/$/);
    expect(new URL(`https://${brand.domain}`).host).toBe(brand.domain);
  });

  it("uses the host Vercel serves until a domain is registered", () => {
    expect(brand.domain).toBe("address-block.vercel.app");
  });
});
