import { describe, expect, it, vi } from "vitest";
import { permissionFor, positionFor, type PositionCallbacks } from "./locate";

describe("locate permission", () => {
  it("reports unavailable when the browser has no geolocation", async () => {
    const query = vi.fn();

    expect(await permissionFor(false, query)).toBe("unavailable");
    expect(query).not.toHaveBeenCalled();
  });

  it.each(["prompt", "granted", "denied"] as const)(
    "reports the %s permission state",
    async (state) => {
      const query = vi.fn().mockResolvedValue({ state });

      expect(await permissionFor(true, query)).toBe(state);
    },
  );

  it("asks for a prompt when the permissions API is missing", async () => {
    expect(await permissionFor(true, null)).toBe("prompt");
  });

  it("asks for a prompt when the permission query fails", async () => {
    const query = vi.fn().mockRejectedValue(new Error("unsupported"));

    expect(await permissionFor(true, query)).toBe("prompt");
  });
});

describe("locate position", () => {
  it("returns the position coordinates and its accuracy", async () => {
    const getCurrentPosition = vi.fn(
      (success: PositionCallbacks["success"]) => {
        success({
          coords: { latitude: 9.0765, longitude: 7.3986, accuracy: 35 },
        });
      },
    );

    expect(await positionFor(getCurrentPosition)).toEqual({
      kind: "position",
      position: { lat: 9.0765, lng: 7.3986 },
      accuracy: 35,
    });
  });

  it("asks for a recent accurate position", async () => {
    const getCurrentPosition = vi.fn(
      (success: PositionCallbacks["success"]) => {
        success({
          coords: { latitude: 9.0765, longitude: 7.3986, accuracy: 10 },
        });
      },
    );

    await positionFor(getCurrentPosition);

    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        maximumAge: 60_000,
        timeout: 10_000,
      },
    );
  });

  it.each([
    [1, "denied"],
    [2, "unavailable"],
    [3, "timeout"],
    [0, "unavailable"],
  ] as const)("maps error code %i to %s", async (code, kind) => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallbacks["success"], error: PositionCallbacks["error"]) => {
        error({ code });
      },
    );

    expect(await positionFor(getCurrentPosition)).toEqual({ kind });
  });

  it("reports unavailable when the request throws", async () => {
    const getCurrentPosition = vi.fn(() => {
      throw new Error("blocked");
    });

    expect(await positionFor(getCurrentPosition)).toEqual({
      kind: "unavailable",
    });
  });
});
