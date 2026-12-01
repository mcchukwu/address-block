import type { LatLng } from "./types";

export type LocatePermission =
  | "prompt"
  | "granted"
  | "denied"
  | "unavailable";

export type LocateState = LocatePermission | "timeout";

export type PositionOutcome =
  | { kind: "position"; position: LatLng; accuracy: number }
  | { kind: "denied" | "unavailable" | "timeout" };

export interface PositionCallbacks {
  success: (position: {
    coords: { latitude: number; longitude: number; accuracy: number };
  }) => void;
  error: (error: { code: number }) => void;
}

export type GetCurrentPosition = (
  success: PositionCallbacks["success"],
  error: PositionCallbacks["error"],
  options: PositionOptions,
) => void;

type PermissionQuery = () => Promise<{ state: string }>;

export const LOCATE_COPY: Record<LocateState, string> = {
  prompt:
    "Your browser will ask for location access. Allow it to find your cell.",
  granted: "Location found. The map is centred on your cell.",
  denied:
    "Location access is blocked. Allow location for this site in your browser settings, then try again.",
  unavailable: "Location is not available in this browser.",
  timeout: "Location took too long. Check your connection and try again.",
};

export const LOCATE_ACTION: Record<LocateState, string> = {
  prompt: "Allow location",
  granted: "Dismiss",
  denied: "Try again",
  unavailable: "Dismiss",
  timeout: "Try again",
};

export function accuracyText(meters: number): string | null {
  if (!Number.isFinite(meters) || meters <= 0) {
    return null;
  }
  if (meters < 1000) {
    return `Accurate to about ${Math.round(meters)} m.`;
  }
  return `Accurate to about ${(meters / 1000).toFixed(1)} km.`;
}

export type AccuracyQuality = "close" | "approximate" | "wide";

export function accuracyQuality(meters: number): AccuracyQuality | null {
  if (!Number.isFinite(meters) || meters <= 0) {
    return null;
  }
  if (meters <= 50) {
    return "close";
  }
  if (meters <= 250) {
    return "approximate";
  }
  return "wide";
}

export async function permissionFor(
  geolocationAvailable: boolean,
  query: PermissionQuery | null,
): Promise<LocatePermission> {
  if (!geolocationAvailable) {
    return "unavailable";
  }
  if (query === null) {
    return "prompt";
  }
  try {
    const status = await query();
    if (status.state === "granted" || status.state === "denied") {
      return status.state;
    }
    return "prompt";
  } catch {
    return "prompt";
  }
}

export function positionFor(
  getCurrentPosition: GetCurrentPosition,
  timeoutMs = 10_000,
): Promise<PositionOutcome> {
  return new Promise((resolve) => {
    try {
      getCurrentPosition(
        (position) =>
          resolve({
            kind: "position",
            position: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
            accuracy: accuracyFor(position.coords.accuracy),
          }),
        (error) => resolve({ kind: failureFor(error.code) }),
        {
          enableHighAccuracy: true,
          maximumAge: 60_000,
          timeout: timeoutMs,
        },
      );
    } catch {
      resolve({ kind: "unavailable" });
    }
  });
}

function failureFor(code: number): Exclude<LocateState, "prompt" | "granted"> {
  if (code === 1) {
    return "denied";
  }
  if (code === 3) {
    return "timeout";
  }
  return "unavailable";
}

function accuracyFor(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}
