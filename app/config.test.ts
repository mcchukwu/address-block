import { afterEach, describe, expect, it, vi } from "vitest";

describe("map config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("reads the map settings from the environment", async () => {
    vi.stubEnv("VITE_MAPS_API_KEY", "test-key");
    vi.stubEnv("VITE_MAPS_MAP_ID", "test-map");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsApiKey).toBe("test-key");
    expect(config.mapsMapId).toBe("test-map");
  });
});
