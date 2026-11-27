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
