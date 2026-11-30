import type { MapFailureKind } from "./types";

const SDK_TIMEOUT_MS = 5_000;
const READY_POLL_MS = 50;

declare global {
  interface Window {
    google?: typeof google;
    gm_authFailure?: () => void;
  }
}

function hasSdk(): boolean {
  return Boolean(window.google?.maps?.importLibrary);
}

let advancedMarker: typeof google.maps.marker.AdvancedMarkerElement | null = null;

async function importMaps(): Promise<MapFailureKind | null> {
  try {
    await window.google?.maps.importLibrary("maps");
    const markers = (await window.google?.maps.importLibrary(
      "marker",
    )) as google.maps.MarkerLibrary | undefined;
    advancedMarker = markers?.AdvancedMarkerElement ?? null;
    return null;
  } catch {
    return "blocked";
  }
}

/** The advanced marker class once its library has loaded. */
export function advancedMarkerElement():
  | typeof google.maps.marker.AdvancedMarkerElement
  | null {
  return advancedMarker;
}

function waitForSdk(): Promise<boolean> {
  return new Promise((resolve) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (hasSdk()) {
        clearInterval(timer);
        resolve(true);
        return;
      }
      if (Date.now() - started >= SDK_TIMEOUT_MS) {
        clearInterval(timer);
        resolve(false);
      }
    }, READY_POLL_MS);
  });
}

/** Waits for the map route's script tag, then imports the maps library. */
export async function loadGoogleMaps(
  apiKey: string,
): Promise<MapFailureKind | null> {
  if (hasSdk()) {
    return importMaps();
  }
  if (!apiKey) {
    return "missing-key";
  }
  if (!(await waitForSdk())) {
    return "timeout";
  }
  return importMaps();
}
