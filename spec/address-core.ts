import {
  GRID_BAND_ROWS,
  GRID_MAX_LATITUDE,
  GRID_MIN_LATITUDE,
  GRID_ROW_DEGREES,
} from "./grid";
import bandSteps from "./bands-1.json" with { type: "json" };
import { deinterleave, interleave, packCell, unpackCell } from "./address-bits";

export const CELL_ADDRESS_VERSION = "cell-address-1";
export const CELL_ADDRESS_GRID_VERSION = "grid-1";

export const MIN_ROW = Math.floor(GRID_MIN_LATITUDE / GRID_ROW_DEGREES);
export const MAX_ROW = Math.floor(GRID_MAX_LATITUDE / GRID_ROW_DEGREES);
export const MIN_COL = Math.floor(-180 / bandSteps[0]);
export const MAX_COL = Math.floor(180 / bandSteps[0]);

const DISTRICT_ROWS = 2_048;
const DISTRICT_COLS = 4_096;
const BLOCK_ROWS = 32;
const BLOCK_COLS = 64;
export const DISTRICT_ROW_COUNT = Math.ceil(
  (MAX_ROW - MIN_ROW + 1) / DISTRICT_ROWS,
);
export const DISTRICT_COL_COUNT = Math.ceil(
  (MAX_COL - MIN_COL + 1) / DISTRICT_COLS,
);

const DISTRICT_ROW_BITS = 12;
const BLOCK_BITS = 6;
const CANONICAL_BITS = 48;
export const MAX_CANONICAL = (1n << BigInt(CANONICAL_BITS)) - 1n;

export type CellAddressErrorCode =
  | "invalid-cell-id"
  | "row-out-of-range"
  | "column-out-of-range"
  | "invalid-word-count"
  | "unknown-word"
  | "unsupported-version"
  | "district-out-of-range"
  | "invalid-base32-length"
  | "invalid-base32-symbol"
  | "invalid-base32-canonical"
  | "invalid-check-character";

export class CellAddressError extends Error {
  constructor(
    readonly code: CellAddressErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "CellAddressError";
  }
}

export function fail(code: CellAddressErrorCode, message: string): never {
  throw new CellAddressError(code, message);
}

function floorDiv(value: number, divisor: number): number {
  return Math.floor(value / divisor);
}

function stepForRow(row: number): number {
  const band = floorDiv(row, GRID_BAND_ROWS);
  const index = band >= 0 ? band : -band - 1;
  const step = bandSteps[index];
  if (!Number.isFinite(step) || step === undefined || step <= 0) {
    fail("row-out-of-range", `Row ${row} has no band step.`);
  }
  return step;
}

export function columnRangeForRow(row: number): readonly [number, number] {
  const step = stepForRow(row);
  return [Math.floor(-180 / step), Math.floor(180 / step)];
}

function parseCellId(cellId: string): { row: number; column: number } {
  const match = /^(-?\d+):(-?\d+)$/.exec(cellId);
  if (!match) {
    fail("invalid-cell-id", `Invalid cell id: ${cellId}`);
  }
  const row = Number(match[1]);
  const column = Number(match[2]);
  if (
    !Number.isSafeInteger(row) ||
    !Number.isSafeInteger(column) ||
    String(row) !== match[1] ||
    String(column) !== match[2]
  ) {
    fail("invalid-cell-id", `Invalid cell id: ${cellId}`);
  }
  return { row, column };
}

function assertRow(row: number): void {
  if (row < MIN_ROW || row > MAX_ROW) {
    fail("row-out-of-range", `Row ${row} is outside ${MIN_ROW}..${MAX_ROW}.`);
  }
}

function assertColumn(row: number, column: number): void {
  const [min, max] = columnRangeForRow(row);
  if (column < min || column > max) {
    fail(
      "column-out-of-range",
      `Column ${column} is outside ${min}..${max} at row ${row}.`,
    );
  }
}

interface CellParts {
  districtRow: number;
  districtCol: number;
  districtIndex: number;
  blockIndex: number;
  cellIndex: number;
}

function partsForCell(cellId: string): CellParts {
  const { row, column } = parseCellId(cellId);
  assertRow(row);
  assertColumn(row, column);
  const rowIndex = row - MIN_ROW;
  const columnIndex = column - MIN_COL;
  const districtRow = floorDiv(rowIndex, DISTRICT_ROWS);
  const districtCol = floorDiv(columnIndex, DISTRICT_COLS);
  if (districtRow >= DISTRICT_ROW_COUNT || districtCol >= DISTRICT_COL_COUNT) {
    fail("district-out-of-range", `Cell ${cellId} is outside the district grid.`);
  }
  const localRow = rowIndex - districtRow * DISTRICT_ROWS;
  const localCol = columnIndex - districtCol * DISTRICT_COLS;
  const blockRow = floorDiv(localRow, BLOCK_ROWS);
  const blockCol = floorDiv(localCol, BLOCK_COLS);
  const cellRow = localRow - blockRow * BLOCK_ROWS;
  const cellCol = localCol - blockCol * BLOCK_COLS;
  return {
    districtRow,
    districtCol,
    districtIndex: interleave(districtRow, districtCol, DISTRICT_ROW_BITS),
    blockIndex: interleave(blockRow, blockCol, BLOCK_BITS),
    cellIndex: packCell(cellRow, cellCol),
  };
}

export function canonicalForCell(cellId: string): bigint {
  const parts = partsForCell(cellId);
  return (
    (BigInt(parts.districtIndex) << 24n) |
    (BigInt(parts.blockIndex) << 12n) |
    BigInt(parts.cellIndex)
  );
}

export function cellForCanonical(canonical: bigint): string {
  if (canonical < 0n || canonical > MAX_CANONICAL) {
    fail("invalid-base32-canonical", "Canonical value is outside 48 bits.");
  }
  const version = Number((canonical >> 11n) & 1n);
  if (version !== 0) {
    fail("unsupported-version", `Unsupported cell address version: ${version}`);
  }
  const cellIndex = Number(canonical & 0x7ffn);
  const blockIndex = Number((canonical >> 12n) & 0xfffn);
  const districtIndex = Number((canonical >> 24n) & 0xffffffn);
  const [districtRow, districtCol] = deinterleave(
    districtIndex,
    DISTRICT_ROW_BITS,
  );
  const [blockRow, blockCol] = deinterleave(blockIndex, BLOCK_BITS);
  const [cellRow, cellCol] = unpackCell(cellIndex);
  if (districtRow >= DISTRICT_ROW_COUNT || districtCol >= DISTRICT_COL_COUNT) {
    fail("district-out-of-range", "District is outside the grid-1 bounds.");
  }
  const row =
    MIN_ROW + districtRow * DISTRICT_ROWS + blockRow * BLOCK_ROWS + cellRow;
  const column =
    MIN_COL + districtCol * DISTRICT_COLS + blockCol * BLOCK_COLS + cellCol;
  assertRow(row);
  assertColumn(row, column);
  return `${row}:${column}`;
}

export function wordIndicesForCanonical(
  canonical: bigint,
): readonly [number, number, number, number] {
  if (canonical < 0n || canonical > MAX_CANONICAL) {
    fail("invalid-base32-canonical", "Canonical value is outside 48 bits.");
  }
  return [
    Number((canonical >> 36n) & 0xfffn),
    Number((canonical >> 24n) & 0xfffn),
    Number((canonical >> 12n) & 0xfffn),
    Number(canonical & 0xfffn),
  ];
}
