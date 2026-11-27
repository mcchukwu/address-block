import type { LatLng } from "./types";

export function pixelFor(
  map: google.maps.Map | null,
  center: LatLng,
  point: LatLng,
): { x: number; y: number } | null {
  const projection = map?.getProjection();
  const element = map?.getDiv();
  if (!map || !projection || !element) {
    return null;
  }
  const world = projection.fromLatLngToPoint(
    new google.maps.LatLng(point.lat, point.lng),
  );
  const centerWorld = projection.fromLatLngToPoint(
    new google.maps.LatLng(center.lat, center.lng),
  );
  if (!world || !centerWorld) {
    return null;
  }
  const scale = 2 ** (map.getZoom() ?? 0);
  return {
    x: (world.x - centerWorld.x) * scale + element.clientWidth / 2,
    y: (world.y - centerWorld.y) * scale + element.clientHeight / 2,
  };
}
