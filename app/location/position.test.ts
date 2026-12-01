import { describe, expect, it } from "vitest";
import { approximatePositionFromHeaders } from "./approximate-position";
import { positionResponse } from "./position-endpoint";

function hostHeaders(entries: Record<string, string>): Headers {
  return new Headers(entries);
}

describe("approximate position", () => {
  it("rounds the host coordinates to two decimals", () => {
    const position = approximatePositionFromHeaders(
      hostHeaders({
        "x-vercel-ip-latitude": "6.52443",
        "x-vercel-ip-longitude": "3.37921",
      }),
    );

    expect(position).toEqual({ lat: 6.52, lng: 3.38 });
  });

  it("rounds negative coordinates to two decimals", () => {
    const position = approximatePositionFromHeaders(
      hostHeaders({
        "x-vercel-ip-latitude": "-33.86882",
        "x-vercel-ip-longitude": "151.20929",
      }),
    );

    expect(position).toEqual({ lat: -33.87, lng: 151.21 });
  });

  it("never returns the visitor's IP address", () => {
    const position = approximatePositionFromHeaders(
      hostHeaders({
        "x-vercel-ip-latitude": "6.52443",
        "x-vercel-ip-longitude": "3.37921",
        "x-forwarded-for": "203.0.113.7",
        "x-real-ip": "203.0.113.7",
        "x-vercel-ip-country": "NG",
        "x-vercel-ip-city": "Lagos",
      }),
    );

    expect(position).not.toBeNull();
    expect(Object.keys(position ?? {}).sort()).toEqual(["lat", "lng"]);
    expect(JSON.stringify(position)).not.toContain("203.0.113.7");
  });

  it("returns an empty result when a header is missing", () => {
    expect(
      approximatePositionFromHeaders(
        hostHeaders({ "x-vercel-ip-latitude": "6.52" }),
      ),
    ).toBeNull();
    expect(
      approximatePositionFromHeaders(
        hostHeaders({ "x-vercel-ip-longitude": "3.38" }),
      ),
    ).toBeNull();
    expect(approximatePositionFromHeaders(hostHeaders({}))).toBeNull();
  });

  it("returns an empty result for coordinates it cannot trust", () => {
    for (const [lat, lng] of [
      ["north", "3.38"],
      ["6.52", "east"],
      ["", "3.38"],
      ["91", "3.38"],
      ["-91", "3.38"],
      ["6.52", "181"],
      ["6.52", "-181"],
      ["NaN", "3.38"],
    ]) {
      expect(
        approximatePositionFromHeaders(
          hostHeaders({
            "x-vercel-ip-latitude": lat,
            "x-vercel-ip-longitude": lng,
          }),
        ),
      ).toBeNull();
    }
  });

  it("answers the client with an empty object when headers are missing", async () => {
    const response = positionResponse(
      new Request("https://wherehood.com/api/position"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({});
  });

  it("answers the client with rounded coordinates and no IP", async () => {
    const response = positionResponse(
      new Request("https://wherehood.com/api/position", {
        headers: {
          "x-vercel-ip-latitude": "6.52443",
          "x-vercel-ip-longitude": "3.37921",
          "x-forwarded-for": "203.0.113.7",
        },
      }),
    );

    expect(await response.json()).toEqual({ lat: 6.52, lng: 3.38 });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
