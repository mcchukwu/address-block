import { cellCenterFor, cellIdFor, type CellId } from "#spec/grid";
import { track } from "../measurement/measurement";
import { EDGE_NUDGE_DURATION_MS } from "./cell-view";
import type { GoogleMapAdapter } from "./google-adapter";
import type { LatLng } from "./types";
import type { SelectionUrl } from "./use-selection-url";

export function useMapNavigation(
  adapter: GoogleMapAdapter | null,
  selection: SelectionUrl,
) {
  function selectCell(cell: CellId): void {
    selection.selectCell(cell);
    adapter?.animateTo(cellCenterFor(cell), EDGE_NUDGE_DURATION_MS);
  }

  function selectPlace(point: LatLng): void {
    selection.selectCell(cellIdFor(point));
    adapter?.animateTo(point, EDGE_NUDGE_DURATION_MS);
  }

  function locateAt(position: LatLng, accuracy: number): void {
    track("selected", "locate");
    selectCell(cellIdFor(position));
    adapter?.showAccuracy(position, accuracy);
  }

  return { selectCell, selectPlace, locateAt };
}
