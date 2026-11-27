import {
  cellAddressBase32,
  decodeCellAddressBase32,
  decodeCellAddressWords,
  formatBase32,
} from "#spec/address";
import type { CellId } from "#spec/grid";

export function encodeCellCode(cellId: CellId): string {
  return formatBase32(cellAddressBase32(cellId));
}

/** Accepts canonical base32 or the dotted four-word form. */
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
