import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import addressVectors from "./vectors-2.json";
import gridVectors3 from "./grid-vectors-3.json";
import gridVectors4 from "./grid-vectors-4.json";
import bands from "./bands-2.json";
import {
  decodeCellAddressBase32,
  decodeCellAddressWords,
  encodeCellAddress,
  formatBase32,
} from "./address-2";
import {
  canonicalForCell,
  CellAddressError,
  CELL_ADDRESS_GRID_VERSION,
  CELL_ADDRESS_VERSION,
  columnRangeForRow,
  DISTRICT_COL_COUNT,
  DISTRICT_ROW_COUNT,
  MAX_COL,
  MAX_ROW,
  MIN_COL,
  MIN_ROW,
  type CellAddressErrorCode,
} from "./address-core-2";
import {
  cellBoundsFor,
  cellIdFor,
  GRID_BAND_COUNT,
  GRID_MAX_ROW,
  GRID_MIN_ROW,
  GRID_ROW_DEGREES,
  GRID_TABLE_SHA256,
  type GridBounds,
} from "./grid-2";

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
  bandCount: number;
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

describe("grid-2 frozen artifacts", () => {
  const bandsRaw = readFileSync(join(process.cwd(), "spec", "bands-2.json"));

  it("hashes the band table", () => {
    expect(createHash("sha256").update(bandsRaw).digest("hex")).toBe(
      "747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9",
    );
    expect(createHash("sha256").update(bandsRaw).digest("hex")).toBe(
      GRID_TABLE_SHA256,
    );
    expect(bands.gridVersion).toBe("grid-2");
  });

  it("pins the version labels", () => {
    expect(CELL_ADDRESS_VERSION).toBe("cell-address-2");
    expect(CELL_ADDRESS_GRID_VERSION).toBe("grid-2");
    expect(addressVectors.addressVersion).toBe(CELL_ADDRESS_VERSION);
    expect(addressVectors.gridVersion).toBe(CELL_ADDRESS_GRID_VERSION);
    expect(addressVectors.wordListVersion).toBe("words-4");
    expect(addressVectors.wordListSha256).toBe(
      "e3da4fd6ff4498a0fdd48eb0bc0e0b588602d0e039dc9d71233e537ed5991ffa",
    );
    expect(gridVectors3.gridVersion).toBe("grid-2");
    expect(gridVectors4.gridVersion).toBe("grid-2");
    expect(GRID_BAND_COUNT).toBe(3_264);
    expect(GRID_MIN_ROW).toBe(-3_316_483);
    expect(GRID_MAX_ROW).toBe(3_316_482);
  });

  it("hashes the vector files", () => {
    expect(hashValue(withoutKeys(gridVectors3, ["gridVersion"]))).toBe(
      "78baa65f0f092a6ca72f59a3f9cc4869e4be168a8865f050e09494d23426e3c9",
    );
    expect(hashValue(withoutKeys(gridVectors4, ["gridVersion"]))).toBe(
      "089d742471d3bf132624021b1856d9cbbb2cb000dd6c593e434fc82eac1d8c73",
    );
    expect(
      hashValue(
        withoutKeys(addressVectors, [
          "addressVersion",
          "gridVersion",
          "wordListVersion",
          "wordListSha256",
        ]),
      ),
    ).toBe("08bc1a0e2003dbc0f26e0eb6ae4dabbe8f748a9845f8040e088bdcf8cf55c792");
  });
});

describe("grid-2 conformance", () => {
  it("passes both vector files with exact IEEE 754 bounds", () => {
    for (const file of [
      gridVectors3 as GridVectorFile,
      gridVectors4 as GridVectorFile,
    ]) {
      expect(file.cellIdFormat).toBe("row:column");
      expect(file.cellSizeMetres).toBe(3);
      expect(file.rowDegrees).toBe(GRID_ROW_DEGREES);
      expect(file.bandCount).toBe(GRID_BAND_COUNT);
      for (const vector of file.vectors) {
        expect(cellIdFor({ lat: vector.lat, lng: vector.lng })).toBe(
          vector.cellId,
        );
        expectBounds(cellBoundsFor(vector.cellId), vector.bounds);
      }
    }
  });
});

describe("cell-address-2 conformance", () => {
  it("fits the 48-bit layout", () => {
    expect(MIN_ROW).toBe(-3_316_483);
    expect(MAX_ROW).toBe(3_316_482);
    expect(MIN_COL).toBe(-6_662_514);
    expect(MAX_COL).toBe(6_662_513);
    expect(DISTRICT_ROW_COUNT).toBe(3_239);
    expect(DISTRICT_COL_COUNT).toBe(3_254);
    expect(DISTRICT_ROW_COUNT).toBeLessThanOrEqual(4_096);
    expect(DISTRICT_COL_COUNT).toBeLessThanOrEqual(4_096);
    expect(columnRangeForRow(333_854)).toEqual([-6_596_222, 6_596_221]);
  });

  it("passes every valid, normalisation and invalid vector", () => {
    for (const vector of addressVectors.vectors) {
      const address = encodeCellAddress(vector.cellId);
      expect(address.canonical).toBe(BigInt(vector.canonicalHex));
      expect(address.base32).toBe(vector.base32);
      expect(address.words).toEqual(vector.words);
      expect(decodeCellAddressWords(vector.words.join(" "))).toBe(
        vector.cellId,
      );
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

  it("formats the short code for display as XXXXX-XXXXX-X", () => {
    const abuja = encodeCellAddress("333854:274662");
    expect(formatBase32(abuja.base32)).toBe("1WTYV-9REM1-T");
  });
});

describe("TypeScript and Go agreement", () => {
  it("passes the independent Go verifier on every vector", () => {
    const output = execFileSync(
      "go",
      [
        "-C",
        "spec",
        "run",
        "./cmd/verify-2",
        "-grid",
        "bands-2.json",
        "-grid-vectors",
        "grid-vectors-3.json,grid-vectors-4.json",
        "-vectors",
        "vectors-2.json",
        "-words",
        "words-4.txt",
      ],
      { encoding: "utf8" },
    );
    expect(output).toContain("OK:");
    expect(output).toContain("72 grid vectors");
    expect(output).toContain("13 address vectors");
  });
});
