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
import { AddressPanel } from "./address-panel";
import {
  EDGE_NUDGE_DURATION_MS,
  selectedCellViewInParts,
  viewportCenter,
} from "./cell-view";
import { GoogleMapAdapter } from "./google-adapter";
import { MapCellIndicator } from "./map-cell-indicator";
import type { MapFailureKind } from "./types";
import { ABUJA_FALLBACK, useSelectionUrl } from "./use-selection-url";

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
  const selection = useSelectionUrl(code, adapter);
  const selectRef = useRef(selection.selectCell);
  selectRef.current = selection.selectCell;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    const map = new GoogleMapAdapter();
    let disposed = false;
    const offError = map.on("error", (error) => {
      if (!disposed) {
        setFailure(error.kind);
      }
    });
    const offIdle = map.on("idle", () => {
      if (!disposed) {
        setBoundsParts(map.getBoundsParts());
      }
    });
    const offClick = map.on("click", (point) => {
      if (!disposed) {
        selectRef.current(cellIdFor(point));
      }
    });
    void map
      .mount(host, {
        center: ABUJA_FALLBACK,
        zoom: 20,
        mapId: import.meta.env.VITE_MAPS_MAP_ID ?? "DEMO_MAP_ID",
        apiKey: import.meta.env.VITE_MAPS_API_KEY ?? "",
        gridZoomThreshold: 19,
      })
      .then(() => {
        if (disposed) {
          map.destroy();
          host.replaceChildren();
          return;
        }
        map.setGridVisible(true);
        setAdapter(map);
        setBoundsParts(map.getBoundsParts());
      });
    return () => {
      disposed = true;
      offError();
      offIdle();
      offClick();
      map.destroy();
      host.replaceChildren();
      setAdapter(null);
    };
  }, []);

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
    selection.selectCell(
      cellIdFor(part ? viewportCenter(part) : ABUJA_FALLBACK),
    );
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
    <main className="map-screen">
      <h1 className="sr-only">Map</h1>
      <div
        ref={hostRef}
        data-testid="map-host"
        className="map-host"
        role="region"
        tabIndex={0}
        aria-label="Map. Press Enter to select the cell at the centre."
        onKeyDown={onKeyDown}
      />
      {!adapter && !failure ? (
        <div className="map-loading" role="status">
          Loading the map
        </div>
      ) : null}
      {failure ? (
        <div className="map-failure" role="alert">
          <div>
            <h2>Map unavailable</h2>
            <p>{FAILURE_COPY[failure]}</p>
          </div>
        </div>
      ) : null}
      <div className="map-tools">
        {selectedView?.offscreen ? (
          <MapCellIndicator
            angle={selectedView.offscreen.angle}
            label={selectedView.offscreen.label}
            onActivate={activateIndicator}
          />
        ) : null}
      </div>
      <AddressPanel
        selectedCell={selection.selectedCell}
        invalidCode={selection.invalidCode}
        copyLink={selection.copyLink}
      />
    </main>
  );
}
