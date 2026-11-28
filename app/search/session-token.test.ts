import { describe, expect, it, vi } from "vitest";
import { newSessionToken } from "./session-token";

describe("search session token", () => {
  it("uses a UUID when the browser provides one", () => {
    const token = newSessionToken();
    expect(token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("falls back to a random identifier without crypto", () => {
    vi.stubGlobal("crypto", undefined);
    expect(newSessionToken()).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
    vi.unstubAllGlobals();
  });
});
