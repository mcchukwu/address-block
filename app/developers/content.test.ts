import { encodeCellAddress } from "#spec/address";
import { cellIdFor } from "#spec/grid";
import { brand } from "../brand";
import {
  DEVELOPERS_MAILTO_URL,
  EMBED_EVENT_SNIPPET,
  EMBED_SNIPPET,
  INSTALL_TARGETS,
  QUICK_START,
  SAMPLE_BASE32,
  SAMPLE_OUTPUT,
  SELF_HOSTED_ORIGIN,
} from "./content";

describe("developers content", () => {
  it("pins the quick start to the frozen sample cell", () => {
    const sample = encodeCellAddress(
      cellIdFor({ lat: 9.05785, lng: 7.49508 }),
    );

    expect(sample.words.join(".")).toBe("default.jargon.ninja.patient");
    expect(sample.base32).toBe("1WTYV9REM1T");
    expect(SAMPLE_BASE32).toBe("1WTYV9REM1T");
    expect(SAMPLE_OUTPUT).toBe("default jargon ninja patient 1WTYV9REM1T");
    expect(QUICK_START).toContain("9.05785");
    expect(QUICK_START).toContain("encodeCellAddress(cell)");
  });

  it("lists one install line for each package registry", () => {
    expect(INSTALL_TARGETS.map((target) => target.command)).toEqual([
      "npm install address-block",
      "dart pub add address_block",
      "go get github.com/mcchukwu/address-block/spec",
    ]);
    expect(INSTALL_TARGETS.map((target) => target.url)).toEqual([
      "https://www.npmjs.com/package/address-block",
      "https://pub.dev/packages/address_block",
      "https://pkg.go.dev/github.com/mcchukwu/address-block/spec",
    ]);
  });

  it("shows a self-hosted embed snippet", () => {
    expect(SELF_HOSTED_ORIGIN).toBe("https://your-domain.example");
    expect(EMBED_SNIPPET).toContain(
      `src="${SELF_HOSTED_ORIGIN}/embed.js"`,
    );
    expect(EMBED_SNIPPET).not.toContain(brand.domain);
    expect(EMBED_SNIPPET).toContain('data-target="#address"');
    expect(EMBED_SNIPPET).toContain('data-container="#picker"');
    expect(EMBED_EVENT_SNIPPET).toContain("address-block:change");
    expect(EMBED_EVENT_SNIPPET).toContain("event.detail.address");
  });

  it("uses a mailto link with a subject", () => {
    const mail = new URL(DEVELOPERS_MAILTO_URL);

    expect(mail.protocol).toBe("mailto:");
    expect(mail.pathname).toBe("developers@wherehood.com");
    expect(mail.searchParams.get("subject")).toBe("Tell us what you need");
  });
});
