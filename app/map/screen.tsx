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
import { mapsApiKey, mapsMapId } from "../config";
import { useAppStore } from "../store";
import {
  EDGE_NUDGE_DURATION_MS,
  selectedCellViewInParts,
  viewportCenter,
} from "./cell-view";
import { GoogleMapAdapter } from "./google-adapter";
import { MapCellIndicator } from "./map-cell-indicator";
import { MapChrome } from "./map-chrome";
import { startViewFor } from "./start-view";
import type { MapFailureKind } from "./types";
import { useSelectionUrl } from "./use-selection-url";

const FAILURE_COPY: Record<MapFailureKind, string> = {
  "missing-key": "The map key is missing. The map cannot be shown.",
  blocked: "The map could not load. Check your connection and try again.",
  timeout:
    "The map is taking too long to load. Check your connection and try again.",
  mount: "The map could not load. Check your connection and try again.",
  auth: "The map key is not authorised. The map cannot be shown.",
};

export function MapScreen({ code }: { code?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [adapter, setAdapter] = useState<GoogleMapAdapter | null>(null);
  const [failure, setFailure] = useState<MapFailureKind | null>(null);
  const [boundsParts, setBoundsParts] = useState<GridBounds[]>([]);
  const [startView] = useState(() => {
    const stored = useAppStore.getState();
    return startViewFor(code, {
      selectedCell: stored.selectedCell,
      camera: stored.camera,
    });
  });
  const selection = useSelectionUrl(code, adapter, startView);
  const selectRef = useRef(selection.selectCell);
  selectRef.current = selection.selectCell;
  const mapType = useAppStore((state) => state.settings.mapType);
  const gridVisible = useAppStore((state) => state.settings.gridVisible);
  const gridStrength = useAppStore((state) => state.settings.gridStrength);
  const controls = useAppStore((state) => state.settings.controls);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    const settings = useAppStore.getState().settings;
    const map = new GoogleMapAdapter();
    map.setMapType(settings.mapType);
    map.setGridVisible(settings.gridVisible);
    map.setGridStrength(settings.gridStrength);
    map.setControls(settings.controls);
    let disposed = false;
    const offError = map.on("error", (error) => {
      if (!disposed) {
        setFailure(error.kind);
      }
    });
    const offIdle = map.on("idle", (viewport) => {
      if (!disposed) {
        setBoundsParts(map.getBoundsParts());
        useAppStore.getState().rememberCamera(viewport);
      }
    });
    const offMapType = map.on("mapTypeChanged", (type) => {
      useAppStore.getState().setMapType(type);
    });
    const offClick = map.on("click", (point) => {
      if (!disposed) {
        selectRef.current(cellIdFor(point));
      }
    });
    void map
      .mount(host, {
        center: startView.camera.center,
        zoom: startView.camera.zoom,
        mapId: mapsMapId,
        apiKey: mapsApiKey,
        mapType: settings.mapType,
        gridZoomThreshold: 19,
      })
      .then(() => {
        if (disposed) {
          map.destroy();
          host.replaceChildren();
          return;
        }
        setAdapter(map);
        setBoundsParts(map.getBoundsParts());
      });
    return () => {
      disposed = true;
      offError();
      offIdle();
      offMapType();
      offClick();
      map.destroy();
      host.replaceChildren();
      setAdapter(null);
    };
  }, [startView]);

  useEffect(() => {
    if (!adapter) {
      return;
    }
    adapter.setMapType(mapType);
    adapter.setGridVisible(gridVisible);
    adapter.setGridStrength(gridStrength);
    adapter.setControls(controls);
  }, [adapter, mapType, gridVisible, gridStrength, controls]);

  const selectedView =
    selection.selectedCell && boundsParts.length > 0
      ? selectedCellViewInParts(selection.selectedCell, boundsParts)
      : null;

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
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

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <h1 className="sr-only">Map</h1>
      <div
        ref={hostRef}
        data-testid="map-host"
        className="absolute inset-0 focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-ring"
        role="region"
        tabIndex={0}
        aria-label="Map. Press Enter to select the cell at the centre."
        onKeyDown={onKeyDown}
      />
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
