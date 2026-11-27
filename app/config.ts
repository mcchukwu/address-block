import type { LatLng } from "./map/types";

export const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY ?? "";
export const mapsMapId = import.meta.env.VITE_MAPS_MAP_ID ?? "DEMO_MAP_ID";
export const lagosCenter: LatLng = { lat: 6.5244, lng: 3.3792 };
