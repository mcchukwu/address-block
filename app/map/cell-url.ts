import {
  cellAddressWords,
  decodeCellAddressBase32,
  decodeCellAddressWords,
} from "../../spec/address-2";
import type { CellId } from "../../spec/grid-2";

export function encodeCellCode(cellId: CellId): string {
  return cellAddressWords(cellId).join(".");
}

/** Accepts the canonical dotted four-word form or a base32 short code. */
export function decodeCellCode(code: string): CellId | null {
  const text = code.trim();
  if (!text) {
    return null;
  }
  try {
    if (text.includes(".")) {
      return decodeCellAddressWords(text.replace(/\./g, " "));
    }
    return decodeCellAddressBase32(text);
  } catch {
    return null;
  }
}
