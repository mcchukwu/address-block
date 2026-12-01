import { useEffect, useState } from "react";
import { POSITION_PATH } from "../location/position-path";
import { useAppStore } from "../store";
import { startViewFor, type StartView, type StoredView } from "./start-view";
import type { LatLng } from "./types";

function positionFrom(value: unknown): LatLng | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const source = value as Record<string, unknown>;
  const { lat, lng } = source;
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null;
  }
  return { lat, lng };
}

async function requestApproximatePosition(
  signal: AbortSignal,
): Promise<LatLng | null> {
  try {
    const response = await fetch(POSITION_PATH, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal,
    });
    if (!response.ok) {
      return null;
    }
    return positionFrom(await response.json());
  } catch {
    return null;
  }
}

function needsApproximatePosition(
  code: string | undefined,
  stored: StoredView,
): boolean {
  return (
    code === undefined && stored.selectedCell === null && stored.camera === null
  );
}

/**
 * The first view is the only one that may wait for the host. Every other route
 * has the answer from the URL or the stored view and mounts at once.
 */
export function useStartView(code: string | undefined): StartView | null {
  const [start] = useState(() => {
    const state = useAppStore.getState();
    const stored: StoredView = {
      selectedCell: state.selectedCell,
      camera: state.camera,
    };
    return {
      code,
      stored,
      needsPosition: needsApproximatePosition(code, stored),
    };
  });
  const [view, setView] = useState<StartView | null>(() =>
    start.needsPosition ? null : startViewFor(start.code, start.stored),
  );

  useEffect(() => {
    if (!start.needsPosition) {
      return;
    }
    const controller = new AbortController();
    void requestApproximatePosition(controller.signal).then((position) => {
      if (!controller.signal.aborted) {
        setView(startViewFor(start.code, start.stored, position));
      }
    });
    return () => controller.abort();
  }, [start]);

  return view;
}
