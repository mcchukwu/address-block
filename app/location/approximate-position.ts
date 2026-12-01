import type { LatLng } from "../map/types";

const LATITUDE_HEADER = "x-vercel-ip-latitude";
const LONGITUDE_HEADER = "x-vercel-ip-longitude";

function coordinate(value: string | null, limit: number): number | null {
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > limit) {
    return null;
  }
  return parsed;
}

function rounded(value: number): number {
  const result = Math.round(value * 100) / 100;
  return Object.is(result, -0) ? 0 : result;
}

/** The host turns the visitor's IP into coordinates; the IP never leaves it. */
export function approximatePositionFromHeaders(headers: Headers): LatLng | null {
  const lat = coordinate(headers.get(LATITUDE_HEADER), 90);
  const lng = coordinate(headers.get(LONGITUDE_HEADER), 180);
  if (lat === null || lng === null) {
    return null;
  }
  return { lat: rounded(lat), lng: rounded(lng) };
}
