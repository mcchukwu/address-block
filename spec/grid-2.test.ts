import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  GRID_BAND_ROWS as OLD_BAND_ROWS,
  GRID_ROW_DEGREES as OLD_ROW_DEGREES,
  stepForRow as oldStepForRow,
} from "./grid";
import { gridLinesForBounds as oldGridLinesForBounds } from "./grid-lines";
import {
  bandColumnsForIndex,
  bandEndRowForIndex,
  bandIndexForRow,
  bandStartRowForIndex,
  cellBoundsFor,
  cellIdFor,
  columnRangeForRow,
  GRID_BAND_COUNT,
  GRID_ROW_DEGREES,
  GRID_TABLE_SHA256,
  GRID_VERSION,
  snapToGrid,
  stepForRow,
} from "./grid-2";
import { seamMeasurementForRow } from "./grid-lines-2";

const WGS84_A = 6378137;
const WGS84_E2 = 0.00669437999014;
const RADIANS_PER_DEGREE = Math.PI / 180;

const ABUJA_ROW = 333_854;
const ABUJA_SEAM_ROW = 333_824;

function metresPerDegreeLongitude(latitude: number): number {
  const sin = Math.sin(latitude * RADIANS_PER_DEGREE);
  return (
    (WGS84_A * Math.cos(latitude * RADIANS_PER_DEGREE) * RADIANS_PER_DEGREE) /
    Math.sqrt(1 - WGS84_E2 * sin * sin)
  );
}

function bandIndices(): number[] {
  const result: number[] = [];
  for (let index = 0; index < GRID_BAND_COUNT / 2; index++) {
    result.push(index, -index - 1);
  }
  return result;
}

describe("the grid-1 Abuja seam", () => {
  it("is a fixed band edge with a measured line shift", () => {
    expect(ABUJA_SEAM_ROW % OLD_BAND_ROWS).toBe(0);
    expect(ABUJA_ROW - ABUJA_SEAM_ROW).toBe(30);

    const seamLatitude = ABUJA_SEAM_ROW * OLD_ROW_DEGREES;
    const lowerStep = oldStepForRow(ABUJA_SEAM_ROW - 1);
    const upperStep = oldStepForRow(ABUJA_SEAM_ROW);
    const lowerColumn = Math.floor(7.49508 / lowerStep);
    const upperColumn = Math.floor(7.49508 / upperStep);
    const shiftDegrees = upperColumn * upperStep - lowerColumn * lowerStep;
    const shiftMetres =
      shiftDegrees * metresPerDegreeLongitude(seamLatitude);

    expect(shiftMetres).toBeCloseTo(0.2754907655760015, 9);

    const lines = oldGridLinesForBounds({
      south: seamLatitude - 0.001,
      west: 7.49,
      north: seamLatitude + 0.001,
      east: 7.5,
    });
    expect(ABUJA_SEAM_ROW / OLD_BAND_ROWS).toBe(326);
    expect(lines.vertical).toHaveLength(2);
    expect(lines.vertical[0].band).toBe(325);
    expect(lines.vertical[1].band).toBe(326);
    expect(lowerStep).not.toBe(upperStep);
    expect(lines.vertical[0].lngs).not.toEqual(lines.vertical[1].lngs);
  });
});

describe("grid-2 artifacts", () => {
  it("pins the version and the band table", () => {
    expect(GRID_VERSION).toBe("grid-2");
    expect(GRID_ROW_DEGREES).toBe(OLD_ROW_DEGREES);
    const raw = readFileSync(join(process.cwd(), "spec", "bands-2.json"));
    expect(createHash("sha256").update(raw).digest("hex")).toBe(
      GRID_TABLE_SHA256,
    );
    expect(GRID_BAND_COUNT).toBe(3_264);
  });

  it("keeps the former Abuja seam inside one band", () => {
    expect(bandIndexForRow(ABUJA_SEAM_ROW)).toBe(bandIndexForRow(ABUJA_ROW));
    const index = bandIndexForRow(ABUJA_ROW);
    expect(bandStartRowForIndex(index)).toBeLessThan(ABUJA_SEAM_ROW);
    expect(bandEndRowForIndex(index)).toBeGreaterThan(ABUJA_ROW);
  });
});

describe("grid-2 width tolerance", () => {
  it("keeps every cell width within 0.25 percent of 3 m", () => {
    const lowest = 3 * (1 - 0.0025);
    const highest = 3 * (1 + 0.0025);
    for (let index = 0; index < GRID_BAND_COUNT / 2; index++) {
      const columns = bandColumnsForIndex(index);
      const latitudes = [
        Math.abs(bandStartRowForIndex(index) * GRID_ROW_DEGREES),
        Math.abs(bandEndRowForIndex(index) * GRID_ROW_DEGREES),
      ];
      for (const latitude of latitudes) {
        const width = (360 / columns) * metresPerDegreeLongitude(latitude);
        expect(width).toBeGreaterThanOrEqual(lowest - 1e-9);
        expect(width).toBeLessThanOrEqual(highest + 1e-9);
      }
    }
  });
});

describe("grid-2 column edges", () => {
  it("shares identical column edges between adjacent rows in a band", () => {
    for (const index of bandIndices()) {
      const columns = bandColumnsForIndex(index);
      const firstRow = bandStartRowForIndex(index);
      const lastRow = bandEndRowForIndex(index) - 1;
      for (const column of [-columns / 2, 0, columns / 2 - 1]) {
        const south = cellBoundsFor(`${firstRow}:${column}`);
        const north = cellBoundsFor(`${lastRow}:${column}`);
        expect(north.west).toBe(south.west);
        expect(north.east).toBe(south.east);
      }
      expect(stepForRow(firstRow)).toBe(stepForRow(lastRow));
    }
  });

  it("closes the antimeridian with no gap or overlap in every band", () => {
    for (const index of bandIndices()) {
      const row = bandStartRowForIndex(index);
      const columns = bandColumnsForIndex(index);
      const [minColumn, maxColumn] = columnRangeForRow(row);
      const west = cellBoundsFor(`${row}:${minColumn}`);
      const east = cellBoundsFor(`${row}:${maxColumn}`);
      const beforeEast = cellBoundsFor(`${row}:${maxColumn - 1}`);

      expect(minColumn).toBe(-columns / 2);
      expect(maxColumn).toBe(columns / 2 - 1);
      expect(west.west).toBe(-180);
      expect(east.east).toBe(180);
      expect(beforeEast.east).toBe(east.west);
      expect(seamMeasurementForRow(row).overlapDegrees).toBe(0);

      const latitude = row * GRID_ROW_DEGREES + GRID_ROW_DEGREES / 2;
      expect(cellIdFor({ lat: latitude, lng: 180 })).toBe(
        `${row}:${minColumn}`,
      );
      expect(cellIdFor({ lat: latitude, lng: -180 })).toBe(
        `${row}:${minColumn}`,
      );
    }
  });
});

describe("grid-2 behaviour", () => {
  it("floors negative coordinates and snaps idempotently", () => {
    expect(cellIdFor({ lat: -0.00003, lng: -0.00003 })).toBe("-2:-2");
    const once = snapToGrid({ lat: 6.5244, lng: 3.3792 });
    expect(snapToGrid(once)).toEqual(once);
    expect(cellIdFor(once)).toBe(cellIdFor({ lat: 6.5244, lng: 3.3792 }));
  });
});
