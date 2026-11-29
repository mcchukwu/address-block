import type { LatLng } from "./map/types";

export type MapColorTheme = "light" | "dark";

const DEMO_MAP_ID = "DEMO_MAP_ID";

export const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY ?? "";

function usableMapId(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (
    !trimmed ||
    trimmed === mapsApiKey ||
    trimmed.startsWith("AIza") ||
    trimmed === DEMO_MAP_ID
  ) {
    return null;
  }
  return trimmed;
}

const lightMapId =
  usableMapId(import.meta.env.VITE_MAPS_MAP_ID_LIGHT) ??
  usableMapId(import.meta.env.VITE_MAPS_MAP_ID) ??
  DEMO_MAP_ID;

const darkMapId = usableMapId(import.meta.env.VITE_MAPS_MAP_ID_DARK);

export const mapsMapId = lightMapId;

/** One Map ID can carry both the light and dark styles. */
export function mapsMapIdFor(theme: MapColorTheme): string {
  return theme === "dark" && darkMapId !== null ? darkMapId : lightMapId;
}

export const lagosCenter: LatLng = { lat: 6.5244, lng: 3.3792 };
