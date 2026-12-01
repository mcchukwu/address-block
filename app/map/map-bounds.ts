import { cellCenterFor, type CellId } from "#spec/grid";
import type { LatLng } from "./types";

const TILE_SIZE = 256;
const MERCATOR_LIMIT = 85.0511287798066;

export const MAP_MAX_LATITUDE = MERCATOR_LIMIT;

export interface MapBoundsOptions {
  minZoom: number;
  restriction: google.maps.MapRestriction;
}

export function minZoomForViewport(width: number, height: number): number {
  const longest = Math.max(
    1,
    Number.isFinite(width) ? width : 0,
    Number.isFinite(height) ? height : 0,
  );
  return Math.max(0, Math.ceil(Math.log2(longest / TILE_SIZE)));
}

export function mapBoundsForSize(
  width: number,
  height: number,
): MapBoundsOptions {
  return {
    minZoom: minZoomForViewport(width, height),
    restriction: {
      latLngBounds: {
        north: MERCATOR_LIMIT,
        south: -MERCATOR_LIMIT,
        west: -180,
        east: 180,
      },
      strictBounds: true,
    },
  };
}

export function visibleLatitudeBounds(
  latitude: number,
  zoom: number,
  viewportHeight: number,
): { south: number; north: number } {
  const world = TILE_SIZE * 2 ** zoom;
  const half = viewportHeight / (2 * world);
  const centre = mercatorY(latitude);
  return {
    south: latitudeAtY(Math.min(1, centre + half)),
    north: latitudeAtY(Math.max(0, centre - half)),
  };
}

export function clampLatitudeForViewport(
  latitude: number,
  zoom: number,
  viewportHeight: number,
): number {
  const world = TILE_SIZE * 2 ** zoom;
  const half = viewportHeight / (2 * world);
  if (half >= 0.5) {
    return 0;
  }
  const centre = Math.min(1 - half, Math.max(half, mercatorY(latitude)));
  return latitudeAtY(centre);
}

export function clampMapCenter(
  center: LatLng,
  zoom: number,
  viewportHeight: number,
): LatLng {
  return {
    lat: clampLatitudeForViewport(center.lat, zoom, viewportHeight),
    lng: center.lng,
  };
}

export function isBeyondMapRange(latitude: number): boolean {
  return Math.abs(latitude) > MERCATOR_LIMIT;
}

export function cellBeyondMapRange(cell: CellId): boolean {
  return isBeyondMapRange(cellCenterFor(cell).lat);
}

function mercatorY(latitude: number): number {
  const sin = Math.sin((latitude * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
}

function latitudeAtY(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}
