import type { MapFailureKind } from "./types";

const SDK_TIMEOUT_MS = 15_000;
const READY_POLL_MS = 50;
const SDK_SCRIPT = "data-address-block-maps";
const SDK_URL = "https://maps.googleapis.com/maps/api/js";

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

function removeScript(): void {
  for (const script of document.querySelectorAll(`script[${SDK_SCRIPT}]`)) {
    script.remove();
  }
}

/** Injects a fresh script so retry can request a script that failed before. */
function loadScript(apiKey: string): Promise<MapFailureKind | null> {
  removeScript();
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = `${SDK_URL}?key=${encodeURIComponent(
      apiKey,
    )}&v=weekly&loading=async`;
    script.setAttribute(SDK_SCRIPT, "");
    let settled = false;
    const finish = (failure: MapFailureKind | null) => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      window.clearInterval(poll);
      script.removeEventListener("error", onError);
      if (failure !== null) {
        script.remove();
      }
      resolve(failure);
    };
    const onError = () => finish("blocked");
    // A loaded script can still be bootstrapping the SDK. Waiting for the
    // namespace avoids reporting a slow first visit as unavailable.
    const poll = window.setInterval(() => {
      if (hasSdk()) {
        finish(null);
      }
    }, READY_POLL_MS);
    const timer = window.setTimeout(() => finish("timeout"), SDK_TIMEOUT_MS);
    script.addEventListener("error", onError);
    document.head.append(script);
  });
}

let sdkLoad: Promise<MapFailureKind | null> | null = null;

/** Loads the Maps SDK on a map surface and reloads it after a failure. */
export async function loadGoogleMaps(
  apiKey: string,
): Promise<MapFailureKind | null> {
  if (hasSdk()) {
    return importMaps();
  }
  if (!apiKey) {
    return "missing-key";
  }
  if (sdkLoad === null) {
    sdkLoad = loadScript(apiKey).then((failure) =>
      failure === null ? importMaps() : failure,
    );
  }
  const failure = await sdkLoad;
  if (failure !== null) {
    sdkLoad = null;
  }
  return failure;
}
