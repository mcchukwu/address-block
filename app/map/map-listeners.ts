import { cellIdFor, type CellId } from "#spec/grid";
import { toMapType, type LatLng, type MapType } from "./types";

export function hoverAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

export interface MapListenerCallbacks {
  hoverEnabled: boolean;
  onIdle: () => void;
  onClick: (point: LatLng) => void;
  onMapType: (type: MapType) => void;
  onHover: (cell: CellId | null) => void;
  onDrag: () => void;
  onZoom: () => void;
}

export function installMapListeners(
  map: google.maps.Map,
  callbacks: MapListenerCallbacks,
): google.maps.MapsEventListener[] {
  const handles = [
    map.addListener("idle", callbacks.onIdle),
    map.addListener("click", (event: google.maps.MapMouseEvent) => {
      const point = event.latLng;
      if (point) {
        callbacks.onClick({ lat: point.lat(), lng: point.lng() });
      }
    }),
    map.addListener("maptypeid_changed", () => {
      callbacks.onMapType(toMapType(map.getMapTypeId()));
    }),
    map.addListener("dragstart", callbacks.onDrag),
    map.addListener("zoom_changed", callbacks.onZoom),
  ];
  if (callbacks.hoverEnabled) {
    handles.push(
      map.addListener("mousemove", (event: google.maps.MapMouseEvent) => {
        const point = event.latLng;
        if (point) {
          callbacks.onHover(
            cellIdFor({ lat: point.lat(), lng: point.lng() }),
          );
        }
      }),
      map.addListener("mouseout", () => callbacks.onHover(null)),
    );
  }
  return handles;
}
