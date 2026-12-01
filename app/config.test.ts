import { afterEach, describe, expect, it, vi } from "vitest";

describe("map config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("reads the map settings from the environment", async () => {
    vi.stubEnv("VITE_MAPS_API_KEY", "test-key");
    vi.stubEnv("VITE_MAPS_MAP_ID", "test-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "");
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

  it("falls back to the light map when a theme ID is missing", async () => {
    vi.stubEnv("VITE_MAPS_MAP_ID", "fallback-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsMapIdFor("light")).toBe("fallback-map");
    expect(config.mapsMapIdFor("dark")).toBe("fallback-map");
  });

  it("uses one map ID for both themes when they share it", async () => {
    vi.stubEnv("VITE_MAPS_MAP_ID", "same-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "same-map");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "same-map");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsMapIdFor("light")).toBe("same-map");
    expect(config.mapsMapIdFor("dark")).toBe("same-map");
  });

  it("never uses the API key as a map ID", async () => {
    vi.stubEnv("VITE_MAPS_API_KEY", "api-key");
    vi.stubEnv("VITE_MAPS_MAP_ID", "api-key");
    vi.stubEnv("VITE_MAPS_MAP_ID_LIGHT", "api-key");
    vi.stubEnv("VITE_MAPS_MAP_ID_DARK", "api-key");
    vi.resetModules();

    const config = await import("./config");

    expect(config.mapsMapId).toBe("DEMO_MAP_ID");
    expect(config.mapsMapIdFor("dark")).toBe("DEMO_MAP_ID");
  });

  it("has no default city", async () => {
    const config = await import("./config");

    expect("lagosCenter" in config).toBe(false);
  });
});
