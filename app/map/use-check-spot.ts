import { useRef, useState } from "react";
import { cellCenterFor, type CellId } from "#spec/grid";
import type { GoogleMapAdapter } from "./google-adapter";
import type { MapType } from "./types";

const CHECK_SPOT_ZOOM = 20;

export function useCheckSpot(
  adapter: GoogleMapAdapter | null,
  selectedCell: CellId | null,
  mapType: MapType,
): { checking: boolean; toggle: () => void } {
  const [checking, setChecking] = useState(false);
  const previousMapType = useRef<MapType>("roadmap");

  function toggle(): void {
    if (!adapter || selectedCell === null) {
      return;
    }
    if (checking) {
      adapter.setMapType(previousMapType.current);
      setChecking(false);
      return;
    }
    previousMapType.current = mapType;
    adapter.setMapType("satellite");
    adapter.setZoom(CHECK_SPOT_ZOOM);
    adapter.setCenter(cellCenterFor(selectedCell));
    setChecking(true);
  }

  return { checking, toggle };
}
