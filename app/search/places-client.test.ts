import { describe, expect, it, vi } from "vitest";
import { createPlacesClient } from "./places-client";

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function autocompleteBody(
  suggestions: Array<{
    placeId: string;
    main: string;
    secondary?: string;
  }>,
): unknown {
  return {
    suggestions: suggestions.map((suggestion) => ({
      placePrediction: {
        placeId: suggestion.placeId,
        text: {
          text: suggestion.secondary
            ? `${suggestion.main}, ${suggestion.secondary}`
            : suggestion.main,
        },
        structuredFormat: {
          mainText: { text: suggestion.main },
          secondaryText: suggestion.secondary
            ? { text: suggestion.secondary }
            : undefined,
        },
      },
    })),
  };
}

describe("places client", () => {
  it("sends a session token and reads the autocomplete response", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        autocompleteBody([
          { placeId: "place-1", main: "Lagos", secondary: "Nigeria" },
          { placeId: "place-2", main: "Lagos Island" },
        ]),
      ),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    const result = await client.suggest(" Lagos ", "session-1");

    expect(result).toEqual([
      { placeId: "place-1", label: "Lagos", detail: "Nigeria" },
      { placeId: "place-2", label: "Lagos Island", detail: "" },
    ]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [input, init] = fetchImpl.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit,
    ];
    expect(input).toBe(
      "https://places.googleapis.com/v1/places:autocomplete",
    );
    expect(init.method).toBe("POST");
    const headers = new Headers(init.headers);
    expect(headers.get("X-Goog-Api-Key")).toBe("test-key");
    expect(headers.get("X-Goog-FieldMask")).toContain(
      "suggestions.placePrediction.placeId",
    );
    expect(JSON.parse(init.body as string)).toEqual({
      input: "Lagos",
      sessionToken: "session-1",
      languageCode: "en",
    });
  });

  it("ignores suggestions without a place prediction", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        suggestions: [
          { queryPrediction: { text: { text: "Lagos" } } },
          {
            placePrediction: {
              placeId: "place-1",
              text: { text: "Lagos" },
              structuredFormat: { mainText: { text: "Lagos" } },
            },
          },
        ],
      }),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    expect(await client.suggest("Lagos", "session-1")).toEqual([
      { placeId: "place-1", label: "Lagos", detail: "" },
    ]);
  });

  it("caches recent autocomplete queries", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(autocompleteBody([{ placeId: "place-1", main: "Lagos" }])),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    await client.suggest("Lagos", "session-1");
    await client.suggest("  lagos  ", "session-2");

    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("evicts the oldest query after five entries", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(autocompleteBody([{ placeId: "place-1", main: "Lagos" }])),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    for (let index = 0; index < 6; index += 1) {
      await client.suggest(`query ${index}`, "session-1");
    }
    await client.suggest("query 0", "session-1");

    expect(fetchImpl).toHaveBeenCalledTimes(7);
  });

  it("resolves a place to coordinates with the same session token", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ location: { latitude: 6.5244, longitude: 3.3792 } }),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    expect(await client.resolve("place/1", "session-1")).toEqual({
      lat: 6.5244,
      lng: 3.3792,
    });
    const [input, init] = fetchImpl.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit,
    ];
    expect(input).toBe(
      "https://places.googleapis.com/v1/places/place%2F1?sessionToken=session-1",
    );
    expect(new Headers(init.headers).get("X-Goog-FieldMask")).toBe("location");
    expect(init.signal).toBeUndefined();
  });

  it("rejects a failed request", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { message: "denied" } }, 403),
    );
    const client = createPlacesClient("test-key", fetchImpl);

    await expect(client.suggest("Lagos", "session-1")).rejects.toThrow(
      "Places request failed with 403",
    );
  });

  it("passes the abort signal through and rejects an aborted search", async () => {
    const fetchImpl = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    const client = createPlacesClient("test-key", fetchImpl);
    const controller = new AbortController();

    const pending = client.suggest("Lagos", "session-1", controller.signal);
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });
});
