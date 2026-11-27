const CELL_ROW_BITS = 5;
const CELL_COL_BITS = 6;

export function interleave(row: number, column: number, bits: number): number {
  let value = 0;
  for (let bit = 0; bit < bits; bit++) {
    value |= ((row >> bit) & 1) << (2 * bit);
    value |= ((column >> bit) & 1) << (2 * bit + 1);
  }
  return value;
}

export function deinterleave(
  value: number,
  bits: number,
): readonly [number, number] {
  let row = 0;
  let column = 0;
  for (let bit = 0; bit < bits; bit++) {
    row |= ((value >> (2 * bit)) & 1) << bit;
    column |= ((value >> (2 * bit + 1)) & 1) << bit;
  }
  return [row, column];
}

export function packCell(row: number, column: number): number {
  let value = 0;
  for (let bit = 0; bit < CELL_ROW_BITS; bit++) {
    value |= ((row >> bit) & 1) << (2 * bit);
  }
  for (let bit = 0; bit < CELL_COL_BITS - 1; bit++) {
    value |= ((column >> bit) & 1) << (2 * bit + 1);
  }
  value |= ((column >> 5) & 1) << 10;
  return value;
}

export function unpackCell(value: number): readonly [number, number] {
  let row = 0;
  let column = 0;
  for (let bit = 0; bit < CELL_ROW_BITS; bit++) {
    row |= ((value >> (2 * bit)) & 1) << bit;
  }
  for (let bit = 0; bit < CELL_COL_BITS - 1; bit++) {
    column |= ((value >> (2 * bit + 1)) & 1) << bit;
  }
  column |= ((value >> 10) & 1) << 5;
  return [row, column];
}
