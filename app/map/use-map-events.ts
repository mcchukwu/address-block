import { useEffect, useRef, useState } from "react";
import { cellIdFor, type CellId, type GridBounds } from "#spec/grid";
import { track } from "../measurement/measurement";
import { useAppStore } from "../store";
import type { GoogleMapAdapter } from "./google-adapter";

/** Keeps the viewport bounds in step with the map and forwards map gestures. */
export function useMapEvents(
  adapter: GoogleMapAdapter | null,
  selectCell: (cell: CellId) => void,
): { boundsParts: GridBounds[]; zoom: number } {
  const [boundsParts, setBoundsParts] = useState<GridBounds[]>([]);
  const [zoom, setZoom] = useState(0);
  const selectRef = useRef(selectCell);
  selectRef.current = selectCell;

  useEffect(() => {
    if (!adapter) {
      return;
    }
    setBoundsParts(adapter.getBoundsParts());
    setZoom(adapter.getZoom());
    const offIdle = adapter.on("idle", (viewport) => {
      setBoundsParts(adapter.getBoundsParts());
      setZoom(viewport.zoom);
      // A first view has no selected cell. Keeping its camera would store the
      // approximate position the host gave, which must stay out of storage.
      if (useAppStore.getState().selectedCell !== null) {
        useAppStore.getState().rememberCamera(viewport);
      }
    });
    const offMapType = adapter.on("mapTypeChanged", (type) => {
      useAppStore.getState().setMapType(type);
    });
    const offClick = adapter.on("click", (point) => {
      const cell = cellIdFor(point);
      track("selected", "map");
      selectRef.current(cell);
      adapter.revealCell(cell);
    });
    return () => {
      offIdle();
      offMapType();
      offClick();
    };
  }, [adapter]);

  return { boundsParts, zoom };
}
