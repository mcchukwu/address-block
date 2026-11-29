import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import bands from "../../../spec/bands-2.json";
import addressVectors from "../../../spec/vectors-2.json";
import gridVectors3 from "../../../spec/grid-vectors-3.json";
import gridVectors4 from "../../../spec/grid-vectors-4.json";
import {
  cellBoundsFor,
  cellCenterFor,
  cellIdFor,
  GRID_BAND_COUNT,
  GRID_ROW_DEGREES,
  GRID_TABLE_SHA256,
  type GridBounds,
} from "../index.js";
import {
  CELL_ADDRESS_GRID_VERSION,
  CELL_ADDRESS_VERSION,
  CellAddressError,
  decodeCellAddressBase32,
  decodeCellAddressWords,
  encodeCellAddress,
  formatBase32,
  type CellAddressErrorCode,
} from "../index.js";

interface GridVectorFile {
  gridVersion: string;
  cellIdFormat: string;
  cellSizeMetres: number;
  rowDegrees: number;
  bandCount: number;
  vectors: Array<{
    label: string;
    lat: number;
    lng: number;
    cellId: string;
    bounds: GridBounds;
  }>;
}

function expectBounds(actual: GridBounds, expected: GridBounds): void {
  expect(actual.south).toBe(expected.south);
  expect(actual.west).toBe(expected.west);
  expect(actual.north).toBe(expected.north);
  expect(actual.east).toBe(expected.east);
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

describe("the published grid entry", () => {
  it("pins the same table and vectors as the repository spec", () => {
    const raw = readFileSync(join(process.cwd(), "spec", "bands-2.json"));
    expect(createHash("sha256").update(raw).digest("hex")).toBe(
      GRID_TABLE_SHA256,
    );
    expect(bands.gridVersion).toBe("grid-2");
    expect(GRID_BAND_COUNT).toBe(3_264);
    expect(GRID_ROW_DEGREES).toBe(0.00002713115198871344);
  });

  it("passes every shared grid vector", () => {
    for (const file of [
      gridVectors3 as GridVectorFile,
      gridVectors4 as GridVectorFile,
    ]) {
      expect(file.bandCount).toBe(GRID_BAND_COUNT);
      for (const vector of file.vectors) {
        expect(cellIdFor({ lat: vector.lat, lng: vector.lng })).toBe(
          vector.cellId,
        );
        expectBounds(cellBoundsFor(vector.cellId), vector.bounds);
        const center = cellCenterFor(vector.cellId);
        expect(center.lat).toBeGreaterThanOrEqual(vector.bounds.south);
        expect(center.lat).toBeLessThanOrEqual(vector.bounds.north);
        expect(center.lng).toBeGreaterThanOrEqual(vector.bounds.west);
        expect(center.lng).toBeLessThanOrEqual(vector.bounds.east);
      }
    }
  });
});

describe("the published address entry", () => {
  it("pins the version labels", () => {
    expect(CELL_ADDRESS_VERSION).toBe("cell-address-2");
    expect(CELL_ADDRESS_GRID_VERSION).toBe("grid-2");
    expect(addressVectors.addressVersion).toBe(CELL_ADDRESS_VERSION);
    expect(addressVectors.gridVersion).toBe(CELL_ADDRESS_GRID_VERSION);
  });

  it("passes every shared address vector in both directions", () => {
    for (const vector of addressVectors.vectors) {
      const address = encodeCellAddress(vector.cellId);
      expect(address.canonical).toBe(BigInt(vector.canonicalHex));
      expect(address.base32).toBe(vector.base32);
      expect(address.words).toEqual(vector.words);
      expect(decodeCellAddressWords(vector.words.join(" "))).toBe(
        vector.cellId,
      );
      expect(decodeCellAddressBase32(vector.base32)).toBe(vector.cellId);
      expectBounds(cellBoundsFor(vector.cellId), vector.bounds);
    }
  });

  it("normalises the same shared inputs", () => {
    for (const item of addressVectors.normalisation) {
      expect(
        item.kind === "words"
          ? decodeCellAddressWords(item.value)
          : decodeCellAddressBase32(item.value),
      ).toBe(item.cellId);
    }
  });

  it("rejects the same shared invalid inputs with the same codes", () => {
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
          () => encodeCellAddress(invalid.value),
          invalid.code as CellAddressErrorCode,
        );
      }
    }
  });

  it("formats the short code for display", () => {
    expect(formatBase32(encodeCellAddress("333854:274662").base32)).toBe(
      "1WTYV-9REM1-T",
    );
  });
});
