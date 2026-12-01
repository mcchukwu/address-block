import { cellIdFor } from "#spec/grid";
import { describe, expect, it } from "vitest";
import {
  MAP_MAX_LATITUDE,
  cellBeyondMapRange,
  clampLatitudeForViewport,
  clampMapCenter,
  isBeyondMapRange,
  mapBoundsForSize,
  minZoomForViewport,
  visibleLatitudeBounds,
} from "./map-bounds";

const SIZES = [
  [320, 568],
  [320, 900],
  [390, 700],
  [390, 844],
  [1440, 600],
  [1440, 900],
] as const;

describe("map bounds", () => {
  it("computes the minimum zoom from the container size", () => {
    expect(minZoomForViewport(256, 256)).toBe(0);
    expect(minZoomForViewport(320, 568)).toBe(2);
    expect(minZoomForViewport(320, 900)).toBe(2);
    expect(minZoomForViewport(390, 700)).toBe(2);
    expect(minZoomForViewport(390, 844)).toBe(2);
    expect(minZoomForViewport(1440, 600)).toBe(3);
    expect(minZoomForViewport(1440, 900)).toBe(3);
    expect(minZoomForViewport(2048, 512)).toBe(3);
    expect(minZoomForViewport(2049, 512)).toBe(4);
  });

  it("fills the world at the minimum zoom and limits latitude only", () => {
    for (const [width, height] of SIZES) {
      const bounds = mapBoundsForSize(width, height);
      expect(bounds.minZoom).toBe(minZoomForViewport(width, height));
      expect(256 * 2 ** bounds.minZoom).toBeGreaterThanOrEqual(
        Math.max(width, height),
      );
      expect(bounds.restriction).toEqual({
        latLngBounds: {
          north: MAP_MAX_LATITUDE,
          south: -MAP_MAX_LATITUDE,
          west: -180,
          east: 180,
        },
        strictBounds: true,
      });
    }
  });

  it("clamps the centre so the viewport stays inside the map at every zoom", () => {
    for (const [width, height] of SIZES) {
      const minZoom = minZoomForViewport(width, height);
      for (let zoom = minZoom; zoom <= 22; zoom += 1) {
        for (const pole of [90, -90]) {
          const latitude = clampLatitudeForViewport(pole, zoom, height);
          expect(Math.abs(latitude)).toBeLessThanOrEqual(MAP_MAX_LATITUDE);
          const visible = visibleLatitudeBounds(latitude, zoom, height);
          expect(visible.north).toBeLessThanOrEqual(MAP_MAX_LATITUDE + 1e-9);
          expect(visible.south).toBeGreaterThanOrEqual(
            -MAP_MAX_LATITUDE - 1e-9,
          );
        }
      }
    }
  });

  it("keeps longitude unchanged when it clamps latitude", () => {
    for (const longitude of [179.9995, -179.9995]) {
      expect(
        clampMapCenter({ lat: 90, lng: longitude }, 3, 900),
      ).toEqual({
        lat: clampLatitudeForViewport(90, 3, 900),
        lng: longitude,
      });
    }
  });

  it("recognises addresses beyond the map's latitude range", () => {
    const northPole = cellIdFor({ lat: 89.9, lng: 0 });
    const southPole = cellIdFor({ lat: -89.9, lng: 0 });
    const lagos = cellIdFor({ lat: 6.5244, lng: 3.3792 });

    expect(isBeyondMapRange(89.9)).toBe(true);
    expect(isBeyondMapRange(-89.9)).toBe(true);
    expect(isBeyondMapRange(85)).toBe(false);
    expect(isBeyondMapRange(0)).toBe(false);
    expect(cellBeyondMapRange(northPole)).toBe(true);
    expect(cellBeyondMapRange(southPole)).toBe(true);
    expect(cellBeyondMapRange(lagos)).toBe(false);
  });
});
