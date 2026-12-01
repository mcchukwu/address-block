import { useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  cellCenterFor,
  cellIdFor,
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
import { MapControls } from "./map-controls";
import { MapHeader } from "./map-header";
import { MapStatus } from "./map-status";
import { AddressDock } from "./address-dock";
import { EXAMPLE_CELL } from "./first-run-content";
import { SearchBox } from "../search/search-box";
import { pulseEnabled } from "./pulse";
import { SelectionPulse } from "./selection-pulse";
import type { StartView } from "./start-view";
import { useAddressDockHeight } from "./use-address-dock-height";
import { useCheckSpot } from "./use-check-spot";
import { useGoogleMap } from "./use-google-map";
import { useMapEvents } from "./use-map-events";
import { useMapNavigation } from "./use-map-navigation";
import { useMapTheme } from "./use-map-theme";
import { useResumeSelection } from "./use-resume-selection";
import { useSelectionPulse } from "./use-selection-pulse";
import { useSelectionUrl } from "./use-selection-url";
import { useStartView } from "./use-start-view";

const GRID_ZOOM_THRESHOLD = 19;

export function MapScreen({
  code,
  embedded = false,
}: {
  code?: string;
  embedded?: boolean;
}) {
  const startView = useStartView(code);
  if (startView === null) {
    return (
      <main className="relative h-dvh w-full overflow-hidden">
        <h1 className="sr-only">Map</h1>
        <MapStatus ready={false} failure={null} />
      </main>
    );
  }
  return (
    <MapCanvas code={code} embedded={embedded} startView={startView} />
  );
}

function MapCanvas({
  code,
  embedded,
  startView,
}: {
  code?: string;
  embedded: boolean;
  startView: StartView;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { mainRef, dockRef } = useAddressDockHeight();
  const theme = useMapTheme();
  const mapType = useAppStore((state) => state.settings.mapType);
  const gridVisible = useAppStore((state) => state.settings.gridVisible);
  const gridStrength = useAppStore((state) => state.settings.gridStrength);
  const controls = useAppStore((state) => state.settings.controls);
  const motion = useAppStore((state) => state.settings.motion);
  const systemReducedMotion = useReducedMotionPreference();
  const { adapter, failure, retry } = useGoogleMap({
    hostRef,
    camera: startView.camera,
    mapId: mapsMapIdFor(theme),
    mapTheme: theme,
    mapType,
    gridVisible,
    gridStrength,
    gridZoomThreshold: GRID_ZOOM_THRESHOLD,
  });
  const selection = useSelectionUrl(code, adapter, startView, !embedded);
  const navigation = useMapNavigation(adapter, selection);
  const { boundsParts, zoom } = useMapEvents(adapter, selection.selectCell);
  const checkSpot = useCheckSpot(adapter, selection.selectedCell, mapType);
  const showCheckSpot =
    selection.selectedCell !== null && zoom >= GRID_ZOOM_THRESHOLD;
  const pulse = useSelectionPulse(
    adapter,
    selection.selectedCell,
    pulseEnabled(motion, systemReducedMotion),
  );
  useResumeSelection(code, adapter, embedded);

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
    const cell = cellIdFor(point);
    selection.selectCell(cell);
    adapter?.revealCell(cell);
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
    <main
      ref={mainRef}
      className="relative h-dvh w-full overflow-hidden"
    >
      <h1 className="sr-only">Map</h1>
      <div
        data-testid="map-region"
        className="absolute inset-0"
      >
        <div
          key={theme}
          ref={hostRef}
          data-testid="map-host"
          data-tile-theme={theme}
          className="map-host absolute inset-0 focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-ring"
          role="region"
          tabIndex={0}
          aria-label="Map. Press Enter to select the cell at the centre."
          onKeyDown={onKeyDown}
        />
        {pulse ? (
          <SelectionPulse key={pulse.key} x={pulse.x} y={pulse.y} />
        ) : null}
        <MapStatus ready={adapter !== null} failure={failure} onRetry={retry} />
        {adapter && !failure ? (
          <MapControls
            controls={controls}
            mapType={mapType}
            onZoomIn={() => adapter.zoomBy(1)}
            onZoomOut={() => adapter.zoomBy(-1)}
            onMapTypeChange={(type) => adapter.setMapType(type)}
            onLocate={navigation.locateAt}
            showCheckSpot={showCheckSpot}
            checkingSpot={checkSpot.checking}
            onCheckSpot={checkSpot.toggle}
            indicator={
              selectedView?.offscreen ? (
                <MapCellIndicator
                  angle={selectedView.offscreen.angle}
                  label={selectedView.offscreen.label}
                  onActivate={activateIndicator}
                />
              ) : null
            }
          />
        ) : null}
        {embedded ? null : <MapHeader />}
        <div
          data-testid="search-slot"
          role="search"
          aria-label="Search"
          className="absolute top-[calc(4.75rem_+_env(safe-area-inset-top))] left-[calc(1rem_+_env(safe-area-inset-left))] z-40 w-[round(down,calc(100%_-_2rem_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)),4px)] lg:left-1/2 lg:w-[17rem] lg:-translate-x-1/2 xl:w-[22rem]"
        >
          <SearchBox
            autoFocus={startView.focusSearch}
            onSelectCell={navigation.selectCell}
            onSelectPlace={navigation.selectPlace}
          />
        </div>
      </div>
      <AddressDock
        dockRef={dockRef}
        selectedCell={selection.selectedCell}
        invalidCode={selection.invalidCode}
        embedded={embedded}
        onTryExample={() => navigation.selectCell(EXAMPLE_CELL)}
      />
    </main>
  );
}
