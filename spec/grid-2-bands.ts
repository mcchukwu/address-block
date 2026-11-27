import bandTable from "./bands-2.json" with { type: "json" };

export const GRID_VERSION = "grid-2";
export const GRID_CELL_METERS = 3;
export const GRID_ROW_DEGREES = 0.00002713115198871344;
export const GRID_MIN_LATITUDE = -89.98;
export const GRID_MAX_LATITUDE = 89.98;
export const GRID_TABLE_SHA256 =
  "747b27e952656d4e631f20a1d5421303c48da2aa94b8bc3533390042ab7bf1c9";
export const GRID_MIN_ROW = Math.floor(GRID_MIN_LATITUDE / GRID_ROW_DEGREES);
export const GRID_MAX_ROW = Math.floor(GRID_MAX_LATITUDE / GRID_ROW_DEGREES);

const BAND_STARTS: readonly number[] = bandTable.startRows;
const BAND_COLUMNS: readonly number[] = bandTable.columns;
const BAND_COUNT = BAND_STARTS.length;
const NORTH_ROW_LIMIT = GRID_MAX_ROW + 1;
const EQUATOR_COLUMNS = BAND_COLUMNS[0];

export const GRID_BAND_COUNT = BAND_COUNT * 2;
export const GRID_MIN_COLUMN = -EQUATOR_COLUMNS / 2;
export const GRID_MAX_COLUMN = EQUATOR_COLUMNS / 2 - 1;

if (
  bandTable.gridVersion !== GRID_VERSION ||
  bandTable.rowDegrees !== GRID_ROW_DEGREES ||
  BAND_STARTS.length !== BAND_COLUMNS.length ||
  BAND_STARTS.length === 0 ||
  BAND_STARTS[0] !== 0 ||
  BAND_STARTS[BAND_COUNT - 1] > GRID_MAX_ROW
) {
  throw new Error("The grid-2 band table is invalid.");
}
for (let index = 0; index < BAND_COUNT; index++) {
  if (
    BAND_COLUMNS[index] <= 0 ||
    BAND_COLUMNS[index] % 2 !== 0 ||
    (index + 1 < BAND_COUNT && BAND_STARTS[index] >= BAND_STARTS[index + 1])
  ) {
    throw new Error("The grid-2 band table is invalid.");
  }
}

function northIndexFor(index: number): number {
  const north = index >= 0 ? index : -index - 1;
  if (north >= BAND_COUNT) {
    throw new RangeError("Latitude is outside the grid band table.");
  }
  return north;
}

export function bandColumnsForIndex(index: number): number {
  return BAND_COLUMNS[northIndexFor(index)];
}

export function bandStartRowForIndex(index: number): number {
  const north = northIndexFor(index);
  if (index >= 0) {
    return BAND_STARTS[north];
  }
  const limit =
    north + 1 < BAND_COUNT ? BAND_STARTS[north + 1] : NORTH_ROW_LIMIT;
  return -limit;
}

export function bandEndRowForIndex(index: number): number {
  const north = northIndexFor(index);
  const limit =
    north + 1 < BAND_COUNT ? BAND_STARTS[north + 1] : NORTH_ROW_LIMIT;
  return index >= 0 ? limit : -BAND_STARTS[north];
}

export function bandIndexForRow(row: number): number {
  if (!Number.isSafeInteger(row) || row < GRID_MIN_ROW || row > GRID_MAX_ROW) {
    throw new RangeError("Latitude is outside the grid band table.");
  }
  const offset = row >= 0 ? row : -row - 1;
  let low = 0;
  let high = BAND_COUNT - 1;
  while (low < high) {
    const middle = (low + high + 1) >>> 1;
    if (BAND_STARTS[middle] <= offset) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }
  return row >= 0 ? low : -low - 1;
}

export function columnsForRow(row: number): number {
  return BAND_COLUMNS[northIndexFor(bandIndexForRow(row))];
}

/** The longitude step of the band containing the row. */
export function stepForRow(row: number): number {
  return 360 / columnsForRow(row);
}

/** The exact columns reachable at a row's latitude band. */
export function columnRangeForRow(row: number): readonly [number, number] {
  const columns = columnsForRow(row);
  return [-columns / 2, columns / 2 - 1];
}
