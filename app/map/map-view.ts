import { splitBoundsAtAntimeridian, type GridBounds } from "#spec/grid";
import type { LatLng } from "./types";

export function readCenter(
  map: google.maps.Map | null,
  fallback: LatLng,
): LatLng {
  const center = map?.getCenter();
  return center
    ? { lat: center.lat(), lng: center.lng() }
    : { ...fallback };
}

export function readZoom(
  map: google.maps.Map | null,
  fallback: number,
): number {
  return map?.getZoom() ?? fallback;
}

export function readBounds(map: google.maps.Map | null): GridBounds | null {
  const bounds = map?.getBounds();
  if (!bounds) {
    return null;
  }
  const northEast = bounds.getNorthEast();
  const southWest = bounds.getSouthWest();
  return {
    south: southWest.lat(),
    west: southWest.lng(),
    north: northEast.lat(),
    east: northEast.lng(),
  };
}

export function readBoundsParts(map: google.maps.Map | null): GridBounds[] {
  const bounds = readBounds(map);
  return bounds ? splitBoundsAtAntimeridian(bounds) : [];
}
