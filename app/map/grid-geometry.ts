import { cellBoundsFor, type CellId, type GridBounds } from "#spec/grid";
import type { GridLines } from "#spec/grid-lines";

export function cellRing(cell: CellId): number[][] {
  const bounds = cellBoundsFor(cell);
  return [
    [bounds.west, bounds.south],
    [bounds.east, bounds.south],
    [bounds.east, bounds.north],
    [bounds.west, bounds.north],
    [bounds.west, bounds.south],
  ];
}

export function cellPath(cell: CellId): google.maps.LatLngLiteral[] {
  return cellRing(cell).map(([lng, lat]) => ({ lat, lng }));
}

export function expandBounds(bounds: GridBounds): GridBounds {
  const latitudePadding = (bounds.north - bounds.south) / 2;
  const longitudePadding = (bounds.east - bounds.west) / 2;
  return {
    south: Math.max(-89.98, bounds.south - latitudePadding),
    west: Math.max(-180, bounds.west - longitudePadding),
    north: Math.min(89.98, bounds.north + latitudePadding),
    east: Math.min(180, bounds.east + longitudePadding),
  };
}

export function toMultiLineString(
  files: readonly GridLines[],
): number[][][] {
  const coordinates: number[][][] = [];
  for (const lines of files) {
    for (const line of lines.horizontal) {
      coordinates.push([
        [line.west, line.lat],
        [line.east, line.lat],
      ]);
    }
    for (const band of lines.vertical) {
      for (const lng of band.lngs) {
        coordinates.push([
          [lng, band.south],
          [lng, band.north],
        ]);
      }
    }
  }
  return coordinates;
}
