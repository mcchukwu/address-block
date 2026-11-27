import type { LatLng } from "./map/types";

export type MapColorTheme = "light" | "dark";

export const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY ?? "";
export const mapsMapId = import.meta.env.VITE_MAPS_MAP_ID ?? "DEMO_MAP_ID";

const mapsMapIdLight = import.meta.env.VITE_MAPS_MAP_ID_LIGHT || mapsMapId;
const mapsMapIdDark = import.meta.env.VITE_MAPS_MAP_ID_DARK || mapsMapId;

export function mapsMapIdFor(theme: MapColorTheme): string {
  return theme === "dark" ? mapsMapIdDark : mapsMapIdLight;
}

export const lagosCenter: LatLng = { lat: 6.5244, lng: 3.3792 };
