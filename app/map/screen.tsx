import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  cellCenterFor,
  cellIdFor,
  type GridBounds,
} from "#spec/grid";
import { mapsMapIdFor } from "../config";
import { useAppStore } from "../store";
import { useReducedMotionPreference } from "../ui/motion";
import {
  EDGE_NUDGE_DURATION_MS,
  selectedCellViewInParts,
  viewportCenter,
} from "./cell-view";
import { MapCellIndicator } from "./map-cell-indicator";
import { MapChrome } from "./map-chrome";
import { MapControls } from "./map-controls";
import { pulseEnabled } from "./pulse";
import { SelectionPulse } from "./selection-pulse";
import { startViewFor } from "./start-view";
import { useGoogleMap } from "./use-google-map";
import { useMapTheme } from "./use-map-theme";
import { useSelectionPulse } from "./use-selection-pulse";
import { useSelectionUrl } from "./use-selection-url";
import type { LatLng, MapFailureKind } from "./types";

const FAILURE_COPY: Record<MapFailureKind, string> = {
  "missing-key": "The map key is missing. The map cannot be shown.",
  blocked: "The map could not load. Check your connection and try again.",
  timeout:
    "The map is taking too long to load. Check your connection and try again.",
  mount: "The map could not load. Check your connection and try again.",
  auth: "The map key is not authorised. The map cannot be shown.",
};

const GRID_ZOOM_THRESHOLD = 19;

export function MapScreen({ code }: { code?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [boundsParts, setBoundsParts] = useState<GridBounds[]>([]);
  const [startView] = useState(() => {
    const stored = useAppStore.getState();
    return startViewFor(code, {
      selectedCell: stored.selectedCell,
      camera: stored.camera,
    });
  });
  const theme = useMapTheme();
  const mapType = useAppStore((state) => state.settings.mapType);
  const gridVisible = useAppStore((state) => state.settings.gridVisible);
  const gridStrength = useAppStore((state) => state.settings.gridStrength);
  const controls = useAppStore((state) => state.settings.controls);
  const motion = useAppStore((state) => state.settings.motion);
  const systemReducedMotion = useReducedMotionPreference();
  const { adapter, failure } = useGoogleMap({
    hostRef,
    camera: startView.camera,
    mapId: mapsMapIdFor(theme),
    mapTheme: theme,
    mapType,
    gridVisible,
    gridStrength,
    gridZoomThreshold: GRID_ZOOM_THRESHOLD,
  });
  const selection = useSelectionUrl(code, adapter, startView);
  const selectRef = useRef(selection.selectCell);
  selectRef.current = selection.selectCell;
  const pulse = useSelectionPulse(
    adapter,
    selection.selectedCell,
    pulseEnabled(motion, systemReducedMotion),
  );

  useEffect(() => {
    if (!adapter) {
      return;
    }
    setBoundsParts(adapter.getBoundsParts());
    const offIdle = adapter.on("idle", (viewport) => {
      setBoundsParts(adapter.getBoundsParts());
      useAppStore.getState().rememberCamera(viewport);
    });
    const offMapType = adapter.on("mapTypeChanged", (type) => {
      useAppStore.getState().setMapType(type);
    });
    const offClick = adapter.on("click", (point) => {
      selectRef.current(cellIdFor(point));
    });
    return () => {
      offIdle();
      offMapType();
      offClick();
    };
  }, [adapter]);

  const selectedView =
    selection.selectedCell && boundsParts.length > 0
      ? selectedCellViewInParts(selection.selectedCell, boundsParts)
      : null;

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    event.preventDefault();
    const part = boundsParts[0];
    const point = part
      ? viewportCenter(part)
      : (adapter?.getCenter() ?? startView.camera.center);
    selection.selectCell(cellIdFor(point));
  }

  function activateIndicator(): void {
    if (selection.selectedCell) {
      adapter?.animateTo(
        cellCenterFor(selection.selectedCell),
        EDGE_NUDGE_DURATION_MS,
      );
    }
  }

  function locateAt(position: LatLng): void {
    const cell = cellIdFor(position);
    selection.selectCell(cell);
    adapter?.animateTo(cellCenterFor(cell), EDGE_NUDGE_DURATION_MS);
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <h1 className="sr-only">Map</h1>
      <div
        key={theme}
        ref={hostRef}
        data-testid="map-host"
        className="absolute inset-0 focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-ring"
        role="region"
        tabIndex={0}
        aria-label="Map. Press Enter to select the cell at the centre."
        onKeyDown={onKeyDown}
      />
      {pulse ? (
        <SelectionPulse key={pulse.key} x={pulse.x} y={pulse.y} />
      ) : null}
      {!adapter && !failure ? (
        <div
          className="absolute inset-0 z-20 grid place-items-center bg-background text-sm text-muted-foreground"
          role="status"
        >
          Loading the map
        </div>
      ) : null}
      {failure ? (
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
      ) : null}
      {adapter && !failure ? (
        <MapControls
          controls={controls}
          mapType={mapType}
          onZoomIn={() => adapter.zoomBy(1)}
          onZoomOut={() => adapter.zoomBy(-1)}
          onMapTypeChange={(type) => adapter.setMapType(type)}
          onLocate={locateAt}
        />
      ) : null}
      <div className="pointer-events-none absolute top-[calc(7.5rem_+_env(safe-area-inset-top))] left-[calc(1rem_+_env(safe-area-inset-left))] z-20 [&>*]:pointer-events-auto md:top-[calc(4.75rem_+_env(safe-area-inset-top))] md:left-auto md:right-[calc(1rem_+_env(safe-area-inset-right))]">
        {selectedView?.offscreen ? (
          <MapCellIndicator
            angle={selectedView.offscreen.angle}
            label={selectedView.offscreen.label}
            onActivate={activateIndicator}
          />
        ) : null}
      </div>
      <MapChrome
        selectedCell={selection.selectedCell}
        invalidCode={selection.invalidCode}
      />
    </main>
  );
}
