import {
  buildShareMessage,
  canonicalAddressUrl,
  cellAddressUrl,
  coordinatesText,
  shareHref,
  shareText,
  shortCodeFor,
} from "./share-links";

const MESSAGE = {
  url: 'https://example.com/a b?q="x"&y=東京',
  text: 'It\'s "hi" & café 東京',
};

const WORDS = "default.jargon.ninja.patient";
const CANONICAL_URL = `https://wherehood.com/${WORDS}`;
const CHANNELS = ["whatsapp", "telegram", "x", "email", "sms"] as const;

const ENCODED_TEXT = "It's%20%22hi%22%20%26%20caf%C3%A9%20%E6%9D%B1%E4%BA%AC";
const ENCODED_URL =
  "https%3A%2F%2Fexample.com%2Fa%20b%3Fq%3D%22x%22%26y%3D%E6%9D%B1%E4%BA%AC";

describe("share links", () => {
  it.each([
    ["whatsapp", `https://wa.me/?text=${ENCODED_TEXT}%20${ENCODED_URL}`],
    [
      "telegram",
      `https://t.me/share/url?url=${ENCODED_URL}&text=${ENCODED_TEXT}`,
    ],
    [
      "x",
      `https://x.com/intent/tweet?url=${ENCODED_URL}&text=${ENCODED_TEXT}`,
    ],
    [
      "email",
      `mailto:?subject=${ENCODED_TEXT}&body=${ENCODED_TEXT}%20${ENCODED_URL}`,
    ],
    ["sms", `sms:?body=${ENCODED_TEXT}%20${ENCODED_URL}`],
  ] as const)(
    "builds the %s link with every value encoded",
    (network, expected) => {
      expect(shareHref(network, MESSAGE)).toBe(expected);
    },
  );
});

describe("share message", () => {
  it("writes the default template without coordinates", () => {
    expect(shareText(WORDS)).toBe(
      `${WORDS} is my exact spot, a 3 m square. Tap to open it on the map:`,
    );
    expect(shareText(WORDS)).not.toMatch(/-?\d+\.\d+/);
  });

  it("keeps the text before the URL under 160 characters", () => {
    const longestWords = "patient.patient.patient.patient";

    expect(shareText(longestWords).length).toBeLessThan(160);
  });

  it.each(CHANNELS)("builds the %s message", (network) => {
    const message = buildShareMessage(WORDS, CANONICAL_URL);

    expect({
      network,
      ...message,
      href: shareHref(network, message),
    }).toMatchSnapshot();
  });
});

describe("cell address URL", () => {
  it("joins the origin and the words", () => {
    expect(
      cellAddressUrl("https://example.com", "default.jargon.ninja.patient"),
    ).toBe("https://example.com/default.jargon.ninja.patient");
  });

  it("keeps one slash between the origin and the words", () => {
    expect(
      cellAddressUrl("https://example.com/", "default.jargon.ninja.patient"),
    ).toBe("https://example.com/default.jargon.ninja.patient");
  });

  it("encodes spaces, quotes, ampersands and unicode", () => {
    expect(cellAddressUrl("https://example.com", 'a b&c/"東京')).toBe(
      "https://example.com/a%20b%26c%2F%22%E6%9D%B1%E4%BA%AC",
    );
  });
});

describe("canonical address URL", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_SITE_ORIGIN", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the canonical domain instead of the current host", () => {
    expect(canonicalAddressUrl("default.jargon.ninja.patient")).toBe(
      "https://wherehood.com/default.jargon.ninja.patient",
    );
  });

  it("uses the configured origin when set", () => {
    vi.stubEnv("VITE_SITE_ORIGIN", "https://preview.example");

    expect(canonicalAddressUrl("default.jargon.ninja.patient")).toBe(
      "https://preview.example/default.jargon.ninja.patient",
    );
  });
});

describe("copy values", () => {
  it("writes the cell centre with six decimal places", () => {
    expect(coordinatesText({ lat: 6.5244, lng: 3.3792 })).toBe(
      "6.524400, 3.379200",
    );
  });

  it("keeps negative and southern coordinates", () => {
    expect(coordinatesText({ lat: -33.8688, lng: -70.6693 })).toBe(
      "-33.868800, -70.669300",
    );
  });

  it("writes the formatted short code for a cell", () => {
    expect(shortCodeFor("333854:274662")).toBe("1WTYV-9REM1-T");
  });
});
