import bandSteps from "./bands-1.json" with { type: "json" };

export const GRID_VERSION = "grid-1";
export const GRID_CELL_METERS = 3;
export const GRID_ROW_DEGREES = 0.00002713115198871344;
export const GRID_BAND_ROWS = 1024;
export const GRID_MIN_LATITUDE = -89.98;
export const GRID_MAX_LATITUDE = 89.98;
export const GRID_TABLE_SHA256 =
  "87496574700c7c693f06b2f379b7239b4af7b8bdde8460ff217a7147e4b2cee2";
export const GRID_MIN_ROW = Math.floor(GRID_MIN_LATITUDE / GRID_ROW_DEGREES);
export const GRID_MAX_ROW = Math.floor(GRID_MAX_LATITUDE / GRID_ROW_DEGREES);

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

function assertFinitePoint(point: GridPoint): void {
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

export function stepForRow(row: number): number {
  const band = Math.floor(row / GRID_BAND_ROWS);
  const index = band >= 0 ? band : -band - 1;
  const step = bandSteps[index];
  if (!Number.isFinite(step) || step === undefined || step <= 0) {
    throw new RangeError("Latitude is outside the grid band table.");
  }
  return step;
}

/** The exact columns reachable at a row's latitude band. */
export function columnRangeForRow(row: number): readonly [number, number] {
  const step = stepForRow(row);
  return [Math.floor(-180 / step), Math.floor(180 / step)];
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
  const column = Math.floor(normalizeLongitude(point.lng) / stepForRow(row));
  return `${row}:${column}`;
}

/** Reconstructs the exact geographic bounds of a cell ID. */
export function cellBoundsFor(id: CellId): GridBounds {
  const { row, column } = parseCellId(id);
  const step = stepForRow(row);
  const south = row * GRID_ROW_DEGREES;
  const west = column * step;
  return { south, west, north: south + GRID_ROW_DEGREES, east: west + step };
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
