import { BrandMark } from "../brand-mark";
import { Button } from "../ui/button";
import type { MapFailureKind } from "./types";

export function MapStatus({
  ready,
  failure,
  onRetry,
}: {
  ready: boolean;
  failure: MapFailureKind | null;
  onRetry?: () => void;
}) {
  if (failure) {
    return (
      <div
        className="absolute inset-0 z-20 grid place-items-center bg-background"
        role="alert"
      >
        <div className="max-w-[22rem] rounded-md border border-border bg-card p-6 text-center shadow-panel">
          <BrandMark className="mx-auto mb-4 size-8 text-accent" />
          <h2 className="mb-2 text-lg font-semibold">Map unavailable</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            The map needs a connection. The words do not.
          </p>
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              className="mt-4 min-h-11 px-5"
              onClick={onRetry}
            >
              Try again
            </Button>
          ) : null}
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
