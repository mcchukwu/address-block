import {
  directionsHref,
  directionsOrder,
  DIRECTIONS_LABELS,
  type DirectionsProvider,
} from "./directions";

const LAGOS = { lat: 6.5244, lng: 3.3792 };
const SANTIAGO = { lat: -33.8688, lng: -70.6693 };

const IOS_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

describe("directions links", () => {
  it.each([
    [
      "google",
      "https://www.google.com/maps/dir/?api=1&destination=6.524400%2C3.379200",
    ],
    ["apple", "https://maps.apple.com/?daddr=6.524400%2C3.379200"],
    ["waze", "https://waze.com/ul?ll=6.524400%2C3.379200&navigate=yes"],
  ] as const)("builds the %s link at the cell centre", (provider, expected) => {
    expect(directionsHref(provider, LAGOS)).toBe(expected);
  });

  it.each([
    [
      "google",
      "https://www.google.com/maps/dir/?api=1&destination=-33.868800%2C-70.669300",
    ],
    ["apple", "https://maps.apple.com/?daddr=-33.868800%2C-70.669300"],
    ["waze", "https://waze.com/ul?ll=-33.868800%2C-70.669300&navigate=yes"],
  ] as const)(
    "keeps negative and southern coordinates for %s",
    (provider, expected) => {
      expect(directionsHref(provider, SANTIAGO)).toBe(expected);
    },
  );

  it("names every provider", () => {
    const providers: DirectionsProvider[] = ["google", "apple", "waze"];
    expect(providers.map((provider) => DIRECTIONS_LABELS[provider])).toEqual([
      "Google Maps",
      "Apple Maps",
      "Waze",
    ]);
  });
});

describe("directions order", () => {
  it("puts Apple Maps first on an iOS user agent", () => {
    expect(directionsOrder(IOS_USER_AGENT)).toEqual([
      "apple",
      "google",
      "waze",
    ]);
  });

  it("puts Google Maps first on an Android user agent", () => {
    expect(directionsOrder(ANDROID_USER_AGENT)).toEqual([
      "google",
      "waze",
      "apple",
    ]);
  });

  it("puts Google Maps first on a desktop user agent", () => {
    expect(directionsOrder(DESKTOP_USER_AGENT)).toEqual([
      "google",
      "apple",
      "waze",
    ]);
  });

  it("lists every provider once", () => {
    for (const userAgent of [
      IOS_USER_AGENT,
      ANDROID_USER_AGENT,
      DESKTOP_USER_AGENT,
    ]) {
      const order = directionsOrder(userAgent);
      expect([...order].sort()).toEqual(["apple", "google", "waze"]);
    }
  });
});
