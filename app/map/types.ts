export interface LatLng {
  lat: number;
  lng: number;
}

export type MapType = "roadmap" | "satellite" | "hybrid" | "terrain";

export const MAP_TYPES: ReadonlyArray<{ value: MapType; label: string }> = [
  { value: "roadmap", label: "Roadmap" },
  { value: "satellite", label: "Satellite" },
  { value: "hybrid", label: "Hybrid" },
  { value: "terrain", label: "Terrain" },
];

export function toMapType(value: string | null | undefined): MapType {
  return value === "satellite" || value === "hybrid" || value === "terrain"
    ? value
    : "roadmap";
}

interface Viewport {
  center: LatLng;
  zoom: number;
}

export type MapFailureKind =
  | "missing-key"
  | "blocked"
  | "timeout"
  | "mount"
  | "auth";

export interface MapMountOptions {
  center: LatLng;
  zoom: number;
  mapId: string;
  apiKey: string;
  mapType?: MapType;
  colorScheme: "light" | "dark";
  gridZoomThreshold: number;
  signal?: AbortSignal;
}

export interface MapEvents {
  ready: undefined;
  error: { kind: MapFailureKind; message: string };
  idle: Viewport;
  click: LatLng;
  mapTypeChanged: MapType;
}
