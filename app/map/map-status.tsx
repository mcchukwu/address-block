import type { MapFailureKind } from "./types";

const FAILURE_COPY: Record<MapFailureKind, string> = {
  "missing-key": "The map key is missing. The map cannot be shown.",
  blocked: "The map could not load. Check your connection and try again.",
  timeout:
    "The map is taking too long to load. Check your connection and try again.",
  mount: "The map could not load. Check your connection and try again.",
  auth: "The map key is not authorised. The map cannot be shown.",
};

export function MapStatus({
  ready,
  failure,
}: {
  ready: boolean;
  failure: MapFailureKind | null;
}) {
  if (failure) {
    return (
      <div
        className="absolute inset-0 z-20 grid place-items-center bg-background"
        role="alert"
      >
        <div className="max-w-[22rem] rounded-md border border-border bg-card p-6 text-center shadow-panel">
          <h2 className="mb-2 text-lg font-semibold">Map unavailable</h2>
          <p className="text-sm text-muted-foreground">
            {FAILURE_COPY[failure]}
          </p>
        </div>
      </div>
    );
  }
  if (!ready) {
    return (
      <div
        className="absolute inset-0 z-20 grid place-items-center bg-background text-sm text-muted-foreground"
        role="status"
      >
        Loading the map
      </div>
    );
  }
  return null;
}
