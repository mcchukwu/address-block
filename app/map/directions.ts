import type { LatLng } from "./types";

export type DirectionsProvider = "google" | "apple" | "waze";

export const DIRECTIONS_LABELS: Record<DirectionsProvider, string> = {
  google: "Google Maps",
  apple: "Apple Maps",
  waze: "Waze",
};

const IOS_USER_AGENT = /iPhone|iPad|iPod/i;
const ANDROID_USER_AGENT = /Android/i;

function destinationText(point: LatLng): string {
  return `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
}

export function directionsHref(
  provider: DirectionsProvider,
  point: LatLng,
): string {
  const destination = encodeURIComponent(destinationText(point));

  switch (provider) {
    case "google":
      return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    case "apple":
      return `https://maps.apple.com/?daddr=${destination}`;
    case "waze":
      return `https://waze.com/ul?ll=${destination}&navigate=yes`;
  }
}

export function directionsOrder(
  userAgent: string,
): readonly DirectionsProvider[] {
  if (IOS_USER_AGENT.test(userAgent)) {
    return ["apple", "google", "waze"];
  }
  if (ANDROID_USER_AGENT.test(userAgent)) {
    return ["google", "waze", "apple"];
  }
  return ["google", "apple", "waze"];
}
