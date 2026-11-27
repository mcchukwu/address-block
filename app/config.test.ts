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

  it("selects the map ID for the resolved theme", async () => {
    vi.stubEnv("VITE_MAPS_MAP_ID", "fallback-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "light-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "dark-map");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsMapIdFor("light")).toBe("light-map");
    expect(config.mapsMapIdFor("dark")).toBe("dark-map");
  });

  it("falls back to the single map ID when a theme ID is missing", async () => {
    vi.stubEnv("VITE_MAPS_MAP_ID", "fallback-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsMapIdFor("light")).toBe("fallback-map");
    expect(config.mapsMapIdFor("dark")).toBe("fallback-map");
  });
});
