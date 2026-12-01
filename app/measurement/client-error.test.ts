import {
  CLIENT_ERROR_MAX_BYTES,
  clientErrorResponse,
  sanitizeClientMessage,
  type ClientErrorOptions,
} from "./client-error";

const callers = new Map<string, number>();

function caller(name = "default"): string {
  const next = (callers.get(name) ?? 0) + 1;
  callers.set(name, next);
  return `203.0.113.${next}`;
}

function jsonRequest(
  body: string,
  options: {
    method?: string;
    contentType?: string | null;
    forwardedFor?: string;
  } = {},
): Request {
  const headers = new Headers();
  const contentType =
    options.contentType === undefined
      ? "application/json"
      : options.contentType;
  if (contentType !== null) {
    headers.set("content-type", contentType);
  }
  headers.set("x-forwarded-for", options.forwardedFor ?? caller());
  return new Request("https://wherehood.com/api/client-error", {
    method: options.method ?? "POST",
    headers,
    body: options.method === "GET" ? undefined : body,
  });
}

function options(
  overrides: Partial<ClientErrorOptions> = {},
): ClientErrorOptions & { logged: string[] } {
  const logged: string[] = [];
  return {
    logged,
    log: (line) => {
      logged.push(line);
    },
    now: () => 1_000,
    limit: 2,
    ...overrides,
  };
}

describe("sanitizeClientMessage", () => {
  it("collapses whitespace and removes control characters", () => {
    expect(sanitizeClientMessage("  Failed\n\tto\u0000 load  ")).toBe(
      "Failed to load",
    );
  });

  it("redacts coordinate pairs", () => {
    expect(sanitizeClientMessage("Failed at 51.5074, -0.1278")).toBe(
      "Failed at [redacted]",
    );
    expect(sanitizeClientMessage("6.5244,3.3792 broke the map")).toBe(
      "[redacted] broke the map",
    );
  });

  it("redacts URLs and four word addresses", () => {
    expect(
      sanitizeClientMessage("Failed at /default.jargon.ninja.patient"),
    ).toBe("Failed at /[redacted]");
    expect(
      sanitizeClientMessage(
        "Failed https://wherehood.com/default.jargon.ninja.patient",
      ),
    ).toBe("Failed [redacted]");
  });

  it("caps the message", () => {
    const message = sanitizeClientMessage("a".repeat(1_000));
    expect(message.length).toBe(160);
  });
});

describe("client error endpoint", () => {
  it("rejects methods other than POST", async () => {
    const current = options();
    const response = await clientErrorResponse(
      jsonRequest("", { method: "GET" }),
      current,
    );

    expect(response.status).toBe(405);
    expect(current.logged).toEqual([]);
  });

  it("rejects a body that is not JSON", async () => {
    const current = options();
    const response = await clientErrorResponse(
      jsonRequest("<script>alert(1)</script>", {
        contentType: "text/html",
      }),
      current,
    );

    expect(response.status).toBe(415);
    expect(current.logged).toEqual([]);
  });

  it("rejects malformed JSON", async () => {
    const current = options();
    const response = await clientErrorResponse(
      jsonRequest('{"message":'),
      current,
    );

    expect(response.status).toBe(400);
    expect(current.logged).toEqual([]);
  });

  it("rejects a missing message", async () => {
    const current = options();
    const response = await clientErrorResponse(
      jsonRequest('{"kind":"error"}'),
      current,
    );

    expect(response.status).toBe(400);
    expect(current.logged).toEqual([]);
  });

  it("rejects an oversized body by content length", async () => {
    const current = options();
    const request = jsonRequest("{}");
    request.headers.set(
      "content-length",
      String(CLIENT_ERROR_MAX_BYTES + 1),
    );
    const response = await clientErrorResponse(request, current);

    expect(response.status).toBe(413);
    expect(current.logged).toEqual([]);
  });

  it("rejects an oversized body without a content length", async () => {
    const current = options();
    const body = JSON.stringify({ message: "a".repeat(CLIENT_ERROR_MAX_BYTES) });
    const response = await clientErrorResponse(jsonRequest(body), current);

    expect(response.status).toBe(413);
    expect(current.logged).toEqual([]);
  });

  it("logs one sanitized line for a valid error", async () => {
    const current = options();
    const response = await clientErrorResponse(
      jsonRequest(
        JSON.stringify({
          message: "Failed at 51.5074, -0.1278\nwhile mounting",
          kind: "error",
        }),
      ),
      current,
    );

    expect(response.status).toBe(204);
    expect(current.logged).toEqual([
      "client-error error: Failed at [redacted] while mounting",
    ]);
    expect(current.logged[0]).not.toMatch(/-?\d{1,3}\.\d+/);
  });

  it("rate limits one caller", async () => {
    const current = options();
    const body = JSON.stringify({ message: "boom" });
    const forwardedFor = "198.51.100.1";

    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(204);
    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(204);
    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(429);
    expect(current.logged).toHaveLength(2);
  });

  it("allows a caller again after the window", async () => {
    let now = 1_000;
    const current = options({ now: () => now });
    const body = JSON.stringify({ message: "boom" });
    const forwardedFor = "198.51.100.2";

    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(204);
    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(204);
    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(429);
    now += 60_000;
    expect(
      (
        await clientErrorResponse(
          jsonRequest(body, { forwardedFor }),
          current,
        )
      ).status,
    ).toBe(204);
  });
});
