import {
  bandColumnsForIndex,
  bandEndRowForIndex,
  bandIndexForRow,
  bandStartRowForIndex,
  columnRangeForRow,
} from "./grid-2-bands";
import {
  assertFiniteBounds,
  cellBoundsFor,
  GRID_ROW_DEGREES,
  type GridBounds,
} from "./grid-2";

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

function longitudeForColumn(column: number, columns: number): number {
  return (column * 360) / columns;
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
  let band = bandIndexForRow(firstRow);
  while (true) {
    const bandStart = bandStartRowForIndex(band);
    const bandEnd = bandEndRowForIndex(band);
    if (bandEnd <= bandStart) {
      throw new RangeError("The grid-2 band table has an empty band.");
    }
    const southRow = Math.max(firstRow, bandStart);
    const northRow = Math.min(lastRow + 1, bandEnd);
    if (northRow > southRow) {
      const columns = bandColumnsForIndex(band);
      const firstColumn = Math.max(
        -columns / 2,
        Math.floor((bounds.west * columns) / 360),
      );
      const lastColumn = Math.min(
        columns / 2,
        Math.floor((bounds.east * columns) / 360),
      );
      const lngs: number[] = [];
      for (let column = firstColumn; column <= lastColumn; column++) {
        lngs.push(longitudeForColumn(column, columns));
      }
      vertical.push({
        band,
        south: Math.max(bounds.south, southRow * GRID_ROW_DEGREES),
        north: Math.min(bounds.north, northRow * GRID_ROW_DEGREES),
        lngs,
      });
    }
    if (bandEnd > lastRow) {
      break;
    }
    band += 1;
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
