import { cellBoundsFor, cellIdFor } from "#spec/grid";
import {
  bearingDegrees,
  boundsContain,
  boundsIntersect,
  compassDirection,
  isNearEdge,
  selectedCellView,
  selectedCellViewInParts,
} from "./cell-view";

const ABUJA = { lat: 9.05785, lng: 7.49508 };
const CELL_ID = cellIdFor(ABUJA);
const CELL = cellBoundsFor(CELL_ID);

function expand(bounds: typeof CELL, ratio: number): typeof CELL {
  const lat = (bounds.north - bounds.south) * ratio;
  const lng = (bounds.east - bounds.west) * ratio;
  return {
    south: bounds.south - lat,
    west: bounds.west - lng,
    north: bounds.north + lat,
    east: bounds.east + lng,
  };
}

const AROUND = expand(CELL, 100);

describe("cell view", () => {
  it("intersects and contains viewports", () => {
    expect(boundsIntersect(CELL, AROUND)).toBe(true);
    expect(boundsContain(AROUND, CELL)).toBe(true);
    expect(
      boundsIntersect(CELL, {
        south: CELL.north + 0.001,
        west: CELL.west,
        north: CELL.north + 0.002,
        east: CELL.east,
      }),
    ).toBe(false);
  });

  it("reads bearings and compass directions", () => {
    const origin = { lat: 9, lng: 7 };
    expect(bearingDegrees(origin, { lat: 9.01, lng: 7 })).toBeCloseTo(0, 6);
    expect(bearingDegrees(origin, { lat: 9, lng: 7.01 })).toBeCloseTo(90, 6);
    expect(bearingDegrees(origin, { lat: 8.99, lng: 7 })).toBeCloseTo(180, 6);
    expect(bearingDegrees(origin, { lat: 9, lng: 6.99 })).toBeCloseTo(270, 6);
    expect(compassDirection(0)).toBe("north");
    expect(compassDirection(135)).toBe("south-east");
    expect(compassDirection(225)).toBe("south-west");
    expect(compassDirection(359)).toBe("north");
  });

  it("reports visible, near-edge and offscreen states", () => {
    expect(selectedCellView(CELL_ID, AROUND).offscreen).toBeNull();
    const north = {
      south: CELL.north + 0.01,
      west: CELL.west - 0.01,
      north: CELL.north + 0.02,
      east: CELL.east + 0.01,
    };
    const view = selectedCellView(CELL_ID, north);
    expect(view.visible).toBe(false);
    expect(view.offscreen?.direction).toBe("south");
    expect(view.offscreen?.angle).toBeCloseTo(180, 6);
    expect(view.offscreen?.label).toBe(
      "Selected cell is off screen to the south. Center it.",
    );
    expect(isNearEdge(CELL_ID, AROUND)).toBe(false);
  });

  it("projects against split viewport parts", () => {
    const parts = [
      { south: -1, west: 179.99, north: 1, east: 180 },
      { south: -1, west: -180, north: 1, east: -179.99 },
    ];
    expect(selectedCellViewInParts(CELL_ID, parts)?.offscreen).not.toBeNull();
    const seamCell = cellIdFor({ lat: 0, lng: 180 });
    const view = selectedCellViewInParts(seamCell, [
      { south: -1, west: 179.99, north: 1, east: 180 },
      { south: -1, west: -180, north: 1, east: -179.99 },
    ]);
    expect(view?.visible).toBe(true);
  });
});
