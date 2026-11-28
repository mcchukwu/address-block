import { encodeCellAddress, type CellAddress } from "#spec/address";
import type { CellId } from "#spec/grid";

export function addressFor(cell: CellId | null): CellAddress | null {
  if (cell === null) {
    return null;
  }
  try {
    return encodeCellAddress(cell);
  } catch {
    return null;
  }
}
