import {
  columnsForRow,
  GRID_MAX_LATITUDE,
  GRID_MIN_LATITUDE,
  GRID_ROW_DEGREES,
} from "./grid-2-bands.js";

export {
  bandColumnsForIndex,
  bandEndRowForIndex,
  bandIndexForRow,
  bandStartRowForIndex,
  columnRangeForRow,
  columnsForRow,
  GRID_BAND_COUNT,
  GRID_CELL_METERS,
  GRID_MAX_COLUMN,
  GRID_MAX_LATITUDE,
  GRID_MAX_ROW,
  GRID_MIN_COLUMN,
  GRID_MIN_LATITUDE,
  GRID_MIN_ROW,
  GRID_ROW_DEGREES,
  GRID_TABLE_SHA256,
  GRID_VERSION,
  stepForRow,
} from "./grid-2-bands.js";

export interface GridPoint {
  lat: number;
  lng: number;
}

export interface GridBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export type CellId = string;

export function assertFinitePoint(point: GridPoint): void {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) {
    throw new RangeError("Grid coordinates must be finite.");
  }
  if (point.lat < GRID_MIN_LATITUDE || point.lat > GRID_MAX_LATITUDE) {
    throw new RangeError("Latitude is outside the grid domain.");
  }
  if (point.lng < -180 || point.lng > 180) {
    throw new RangeError("Longitude is outside the grid domain.");
  }
}

export function assertFiniteBounds(bounds: GridBounds): void {
  if (
    !Number.isFinite(bounds.south) ||
    !Number.isFinite(bounds.west) ||
    !Number.isFinite(bounds.north) ||
    !Number.isFinite(bounds.east)
  ) {
    throw new RangeError("Grid bounds must be finite.");
  }
  if (bounds.south > bounds.north || bounds.west > bounds.east) {
    throw new RangeError("Grid bounds must be ordered south-west to north-east.");
  }
  assertFinitePoint({ lat: bounds.south, lng: bounds.west });
  assertFinitePoint({ lat: bounds.north, lng: bounds.east });
}

/** The cell meridian uses [-180, 180): both exact ±180 belong to MIN_COL. */
export function normalizeLongitude(lng: number): number {
  return lng === 180 ? -180 : lng;
}

function columnForLongitude(lng: number, columns: number): number {
  const min = -columns / 2;
  const max = columns / 2 - 1;
  const column = Math.floor((normalizeLongitude(lng) * columns) / 360);
  if (column < min) {
    return min;
  }
  if (column > max) {
    return max;
  }
  return column;
}

function parseCellId(id: CellId): { row: number; column: number } {
  const match = /^(-?\d+):(-?\d+)$/.exec(id);
  if (!match) {
    throw new TypeError(`Invalid cell id: ${id}`);
  }
  const row = Number(match[1]);
  const column = Number(match[2]);
  if (
    !Number.isSafeInteger(row) ||
    !Number.isSafeInteger(column) ||
    String(row) !== match[1] ||
    String(column) !== match[2]
  ) {
    throw new TypeError(`Invalid cell id: ${id}`);
  }
  return { row, column };
}

/** Maps any supported point to its global cell ID, `row:column`. */
export function cellIdFor(point: GridPoint): CellId {
  assertFinitePoint(point);
  const row = Math.floor(point.lat / GRID_ROW_DEGREES);
  const columns = columnsForRow(row);
  const column = columnForLongitude(point.lng, columns);
  return `${row}:${column}`;
}

/** Reconstructs the exact geographic bounds of a cell ID. */
export function cellBoundsFor(id: CellId): GridBounds {
  const { row, column } = parseCellId(id);
  const columns = columnsForRow(row);
  const south = row * GRID_ROW_DEGREES;
  return {
    south,
    west: (column * 360) / columns,
    north: south + GRID_ROW_DEGREES,
    east: ((column + 1) * 360) / columns,
  };
}

/** The centre of a cell. */
export function cellCenterFor(id: CellId): GridPoint {
  const bounds = cellBoundsFor(id);
  return {
    lat: bounds.south + GRID_ROW_DEGREES / 2,
    lng: bounds.west + (bounds.east - bounds.west) / 2,
  };
}

/** Floors a point to the centre of its cell. Idempotent. */
export function snapToGrid(point: GridPoint): GridPoint {
  return cellCenterFor(cellIdFor(point));
}

/** Splits a viewport that crosses ±180 into non-crossing rectangles. */
export function splitBoundsAtAntimeridian(bounds: GridBounds): GridBounds[] {
  if (
    !Number.isFinite(bounds.south) ||
    !Number.isFinite(bounds.west) ||
    !Number.isFinite(bounds.north) ||
    !Number.isFinite(bounds.east) ||
    bounds.south > bounds.north
  ) {
    throw new RangeError("Grid bounds are invalid.");
  }

  const south = bounds.south;
  const north = bounds.north;
  const west = bounds.west;
  const east = bounds.east;

  if (west > east) {
    return [
      { south, west, north, east: 180 },
      { south, west: -180, north, east },
    ].filter((part) => part.west < part.east) as GridBounds[];
  }
  if (east > 180) {
    return [
      { south, west, north, east: 180 },
      { south, west: -180, north, east: east - 360 },
    ].filter((part) => part.west < part.east) as GridBounds[];
  }
  if (west < -180) {
    return [
      { south, west: west + 360, north, east: 180 },
      { south, west: -180, north, east },
    ].filter((part) => part.west < part.east) as GridBounds[];
  }
  return [{ south, west, north, east }];
}
