import {
  assertFiniteBounds,
  cellBoundsFor,
  columnRangeForRow,
  GRID_BAND_ROWS,
  GRID_ROW_DEGREES,
  stepForRow,
  type GridBounds,
} from "./grid";

export interface GridHorizontalLine {
  lat: number;
  west: number;
  east: number;
}

export interface GridVerticalLine {
  band: number;
  south: number;
  north: number;
  lngs: number[];
}

export interface GridLines {
  horizontal: GridHorizontalLine[];
  vertical: GridVerticalLine[];
}

export interface SeamMeasurement {
  row: number;
  minColumn: number;
  maxColumn: number;
  west: GridBounds;
  east: GridBounds;
  overlapDegrees: number;
}

/** The visible cell boundaries in geographic coordinates. */
export function gridLinesForBounds(bounds: GridBounds): GridLines {
  assertFiniteBounds(bounds);
  const firstRow = Math.floor(bounds.south / GRID_ROW_DEGREES);
  const lastRow = Math.floor(bounds.north / GRID_ROW_DEGREES);
  const horizontal: GridHorizontalLine[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    horizontal.push({
      lat: row * GRID_ROW_DEGREES,
      west: bounds.west,
      east: bounds.east,
    });
  }

  const vertical: GridVerticalLine[] = [];
  const firstBand = Math.floor(firstRow / GRID_BAND_ROWS);
  const lastBand = Math.floor(lastRow / GRID_BAND_ROWS);
  for (let band = firstBand; band <= lastBand; band++) {
    const bandStartRow = band * GRID_BAND_ROWS;
    const south = Math.max(bounds.south, bandStartRow * GRID_ROW_DEGREES);
    const north = Math.min(
      bounds.north,
      (bandStartRow + GRID_BAND_ROWS) * GRID_ROW_DEGREES,
    );
    if (north <= south) {
      continue;
    }
    const step = stepForRow(bandStartRow);
    const firstColumn = Math.floor(bounds.west / step);
    const lastColumn = Math.floor(bounds.east / step);
    const lngs: number[] = [];
    for (let column = firstColumn; column <= lastColumn; column++) {
      lngs.push(column * step);
    }
    vertical.push({ band, south, north, lngs });
  }
  return { horizontal, vertical };
}

/** The shared longitude interval between the two seam-edge cells at a row. */
export function seamMeasurementForRow(row: number): SeamMeasurement {
  const [minColumn, maxColumn] = columnRangeForRow(row);
  const west = cellBoundsFor(`${row}:${minColumn}`);
  const east = cellBoundsFor(`${row}:${maxColumn}`);
  const overlapDegrees =
    Math.min(east.east, west.east + 360) -
    Math.max(east.west, west.west + 360);
  return { row, minColumn, maxColumn, west, east, overlapDegrees };
}
