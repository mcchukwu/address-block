import { useEffect, useRef, useState } from "react";
import { cellCenterFor, type CellId } from "#spec/grid";
import type { GoogleMapAdapter } from "./google-adapter";

const PULSE_MS = 900;

interface Pulse {
  key: string;
  x: number;
  y: number;
}

export function useSelectionPulse(
  adapter: GoogleMapAdapter | null,
  selectedCell: CellId | null,
  enabled: boolean,
): Pulse | null {
  const [pulse, setPulse] = useState<Pulse | null>(null);
  const pulsedFor = useRef<CellId | null>(null);

  useEffect(() => {
    if (!adapter || !selectedCell || !enabled) {
      if (!selectedCell) {
        pulsedFor.current = null;
      }
      setPulse(null);
      return;
    }
    if (pulsedFor.current === selectedCell) {
      return;
    }
    const position = adapter.pixelFor(cellCenterFor(selectedCell));
    if (!position) {
      return;
    }
    pulsedFor.current = selectedCell;
    setPulse({
      key: `${selectedCell}-${Date.now()}`,
      x: position.x,
      y: position.y,
    });
    const timer = window.setTimeout(() => setPulse(null), PULSE_MS);
    return () => window.clearTimeout(timer);
  }, [adapter, selectedCell, enabled]);

  return pulse;
}
