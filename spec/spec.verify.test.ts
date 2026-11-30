import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import addressVectors from "./vectors-1.json";
import gridVectors1 from "./grid-vectors-1.json";
import gridVectors2 from "./grid-vectors-2.json";
import bands from "./bands-1.json";
import { WORDS, encodeCellAddress, decodeCellAddressBase32, decodeCellAddressWords } from "./address";
import {
  canonicalForCell,
  CellAddressError,
  CELL_ADDRESS_GRID_VERSION,
  CELL_ADDRESS_VERSION,
  type CellAddressErrorCode,
} from "./address-core";
import {
  cellBoundsFor,
  cellIdFor,
  GRID_BAND_ROWS,
  GRID_MAX_ROW,
  GRID_MIN_ROW,
  GRID_ROW_DEGREES,
  GRID_TABLE_SHA256,
  snapToGrid,
  splitBoundsAtAntimeridian,
  type GridBounds,
} from "./grid";
import { gridLinesForBounds, seamMeasurementForRow } from "./grid-lines";

interface GridVector {
  label: string;
  lat: number;
  lng: number;
  cellId: string;
  bounds: GridBounds;
}

interface GridVectorFile {
  gridVersion: string;
  cellIdFormat: string;
  cellSizeMetres: number;
  rowDegrees: number;
  bandRows: number;
  vectors: GridVector[];
}

function expectCode(action: () => unknown, code: CellAddressErrorCode): void {
  try {
    action();
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(CellAddressError);
    expect((error as CellAddressError).code).toBe(code);
    return;
  }
  throw new Error(`Expected ${code}, but the call succeeded.`);
}

function expectBounds(actual: GridBounds, expected: GridBounds): void {
  expect(actual.south).toBe(expected.south);
  expect(actual.west).toBe(expected.west);
  expect(actual.north).toBe(expected.north);
  expect(actual.east).toBe(expected.east);
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      result[key] = canonical((value as Record<string, unknown>)[key]);
    }
    return result;
  }
  return value;
}

function hashValue(value: unknown): string {
  return createHash("sha256")
    .update(JSON.stringify(canonical(value)))
    .digest("hex");
}

function withoutKeys(value: unknown, keys: readonly string[]): unknown {
  const result = { ...(value as Record<string, unknown>) };
  for (const key of keys) {
    delete result[key];
  }
  return result;
}

const WGS84_A = 6378137;
const WGS84_E2 = 0.00669437999014;
const RADIANS_PER_DEGREE = Math.PI / 180;

function metresPerDegreeLatitude(latitude: number): number {
  const sin = Math.sin(latitude * RADIANS_PER_DEGREE);
  return (
    (WGS84_A * (1 - WGS84_E2) * RADIANS_PER_DEGREE) /
    Math.pow(1 - WGS84_E2 * sin * sin, 1.5)
  );
}

function metresPerDegreeLongitude(latitude: number): number {
  const sin = Math.sin(latitude * RADIANS_PER_DEGREE);
  return (
    (WGS84_A * Math.cos(latitude * RADIANS_PER_DEGREE) * RADIANS_PER_DEGREE) /
    Math.sqrt(1 - WGS84_E2 * sin * sin)
  );
}

describe("frozen artifacts", () => {
  const wordsRaw = readFileSync(join(process.cwd(), "spec", "words-4.txt"), "utf8");
  const bandsRaw = readFileSync(join(process.cwd(), "spec", "bands-1.json"));

  it("hashes the word list and checks the module against it", () => {
    expect(createHash("sha256").update(wordsRaw).digest("hex")).toBe(
      "e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa",
    );
    expect(wordsRaw).toBe(`${WORDS.join("\n")}\n`);
    expect(WORDS).toHaveLength(4_096);
  });

  it("hashes the band table", () => {
    expect(createHash("sha256").update(bandsRaw).digest("hex")).toBe(
      GRID_TABLE_SHA256,
    );
  });

  it("pins the version labels and old numeric projections", () => {
    expect(CELL_ADDRESS_VERSION).toBe("cell-address-1");
    expect(CELL_ADDRESS_GRID_VERSION).toBe("grid-1");
    expect(addressVectors.addressVersion).toBe(CELL_ADDRESS_VERSION);
    expect(addressVectors.gridVersion).toBe(CELL_ADDRESS_GRID_VERSION);
    expect(addressVectors.wordListVersion).toBe("words-4");
    expect(addressVectors.wordListSha256).toBe(
      "e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa",
    );
    expect(gridVectors1.gridVersion).toBe("grid-1");
    expect(gridVectors2.gridVersion).toBe("grid-1");
    expect(
      hashValue(
        withoutKeys(addressVectors, [
          "addressVersion",
          "gridVersion",
          "wordListVersion",
          "wordListSha256",
        ]),
      ),
    ).toBe("80c49aa8756a1d4eee9cf0a7e0ffc4efdb760de4ed551dfa4085cd919f20c3ea");
    expect(hashValue(withoutKeys(gridVectors1, ["gridVersion"]))).toBe(
      "b8fd046c851bb42900e230622309f88a4de5fa6c6d93b31dd82e712afb407b20",
    );
  });
});

describe("grid conformance", () => {
  it("passes both vector files with exact IEEE 754 bounds", () => {
    for (const file of [
      gridVectors1 as GridVectorFile,
      gridVectors2 as GridVectorFile,
    ]) {
      expect(file.cellIdFormat).toBe("row:column");
      expect(file.cellSizeMetres).toBe(3);
      expect(file.rowDegrees).toBe(GRID_ROW_DEGREES);
      expect(file.bandRows).toBe(GRID_BAND_ROWS);
      for (const vector of file.vectors) {
        expect(cellIdFor({ lat: vector.lat, lng: vector.lng })).toBe(
          vector.cellId,
        );
        expectBounds(cellBoundsFor(vector.cellId), vector.bounds);
      }
    }
  });

  it("resolves both exact ±180 points to the westernmost cell", () => {
    const minColumn = Math.floor(-180 / bands[0]);
    const maxColumn = Math.floor(180 / bands[0]);
    expect(cellIdFor({ lat: 0, lng: 180 })).toBe(`0:${minColumn}`);
    expect(cellIdFor({ lat: 0, lng: -180 })).toBe(`0:${minColumn}`);

    const east = cellIdFor({ lat: 0, lng: 179.99999659616142 });
    const west = cellIdFor({ lat: 0, lng: -179.99999659616142 });
    expect(east).toBe(`0:${maxColumn}`);
    expect(west).toBe(`0:${minColumn}`);
    expectBounds(cellBoundsFor(east), {
      south: 0,
      west: 179.99999319232285,
      north: GRID_ROW_DEGREES,
      east: 180.00002014178216,
    });
  });

  it("measures the seam overlap across every band", () => {
    let maximum = seamMeasurementForRow(0);
    for (let band = 0; band < bands.length; band++) {
      const row = band * GRID_BAND_ROWS;
      if (row > GRID_MAX_ROW) {
        break;
      }
      const measurement = seamMeasurementForRow(row);
      expect(measurement.west.west).toBeLessThan(-180);
      expect(measurement.east.east).toBeGreaterThan(180);
      expect(measurement.overlapDegrees).toBeGreaterThan(0);
      if (measurement.overlapDegrees > maximum.overlapDegrees) {
        maximum = measurement;
      }
    }
    for (let band = 1; band < bands.length; band++) {
      const row = -band * GRID_BAND_ROWS;
      if (row < GRID_MIN_ROW) {
        break;
      }
      const measurement = seamMeasurementForRow(row);
      expect(measurement.west.west).toBeLessThan(-180);
      expect(measurement.east.east).toBeGreaterThan(180);
      expect(measurement.overlapDegrees).toBeGreaterThan(0);
    }
    expect(maximum.row).toBe(3_315_712);
    expect(maximum.overlapDegrees).toBeCloseTo(0.0319623506123321, 12);
    expect(seamMeasurementForRow(0).overlapDegrees).toBeCloseTo(
      0.000013615354305329674,
      15,
    );
  });

  it("keeps grid lines geographic through a band boundary", () => {
    const boundary = 327 * GRID_BAND_ROWS * GRID_ROW_DEGREES;
    const lines = gridLinesForBounds({
      south: boundary - 0.001,
      west: 7.49,
      north: boundary + 0.001,
      east: 7.5,
    });
    expect(lines.vertical).toHaveLength(2);
    expect(lines.vertical[0].band).toBe(326);
    expect(lines.vertical[1].band).toBe(327);
  });

  it("keeps a 3 m cell within the product latitudes", () => {
    for (const latitude of [4.5, 9.05785, 12.5]) {
      const bounds = cellBoundsFor(cellIdFor({ lat: latitude, lng: 7.49508 }));
      const centre = (bounds.south + bounds.north) / 2;
      const width =
        (bounds.east - bounds.west) * metresPerDegreeLongitude(centre);
      const height =
        (bounds.north - bounds.south) * metresPerDegreeLatitude(centre);
      expect(Math.abs(width - 3)).toBeLessThan(0.0002);
      expect(Math.abs(height - 3)).toBeLessThan(0.002);
    }
  });

  it("floors negative coordinates and snaps idempotently", () => {
    expect(cellIdFor({ lat: -0.00003, lng: -0.00003 })).toBe("-2:-2");
    const once = snapToGrid({ lat: 6.5244, lng: 3.3792 });
    expect(snapToGrid(once)).toEqual(once);
    expect(cellIdFor(once)).toBe(cellIdFor({ lat: 6.5244, lng: 3.3792 }));
  });

  it("splits a viewport crossing ±180 into two parts", () => {
    const parts = splitBoundsAtAntimeridian({
      south: -1,
      west: 179.99,
      north: 1,
      east: 180.01,
    });
    expect(parts).toHaveLength(2);
    expect(parts[0]).toEqual({ south: -1, west: 179.99, north: 1, east: 180 });
    expect(parts[1]).toEqual({
      south: -1,
      west: -180,
      north: 1,
      east: -179.99,
    });
    expect(
      splitBoundsAtAntimeridian({ south: -1, west: 179.99, north: 1, east: -179.99 }),
    ).toHaveLength(2);
  });
});

describe("address conformance", () => {
  it("passes every valid, normalisation and invalid vector", () => {
    for (const vector of addressVectors.vectors) {
      const address = encodeCellAddress(vector.cellId);
      expect(address.canonical).toBe(BigInt(vector.canonicalHex));
      expect(address.base32).toBe(vector.base32);
      expect(address.words).toEqual(vector.words);
      expect(decodeCellAddressWords(vector.words.join(" "))).toBe(vector.cellId);
      expect(decodeCellAddressBase32(vector.base32)).toBe(vector.cellId);
      expect(canonicalForCell(vector.cellId)).toBe(address.canonical);
      expectBounds(cellBoundsFor(vector.cellId), vector.bounds);
    }

    for (const item of addressVectors.normalisation) {
      expect(
        item.kind === "words"
          ? decodeCellAddressWords(item.value)
          : decodeCellAddressBase32(item.value),
      ).toBe(item.cellId);
    }

    for (const invalid of addressVectors.invalid) {
      if (invalid.kind === "words") {
        expectCode(
          () => decodeCellAddressWords(invalid.value),
          invalid.code as CellAddressErrorCode,
        );
      } else if (invalid.kind === "base32") {
        expectCode(
          () => decodeCellAddressBase32(invalid.value),
          invalid.code as CellAddressErrorCode,
        );
      } else {
        expectCode(
          () => canonicalForCell(invalid.value),
          invalid.code as CellAddressErrorCode,
        );
      }
    }
  });
});
