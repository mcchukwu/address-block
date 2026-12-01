import { cellCenterFor, type CellId } from "#spec/grid";
import type { AppCamera } from "../store-schema";
import { decodeCellCode } from "./cell-url";
import type { LatLng } from "./types";

const DEFAULT_ZOOM = 20;

export const CITY_ZOOM = 12;
export const WORLD_ZOOM = 0;
const WORLD_CENTER: LatLng = { lat: 0, lng: 0 };

export interface StartView {
  selectedCell: CellId | null;
  camera: AppCamera;
  invalidCode: boolean;
  focusSearch: boolean;
}

export interface StoredView {
  selectedCell: CellId | null;
  camera: AppCamera | null;
}

function cameraForCell(cell: CellId, zoom = DEFAULT_ZOOM): AppCamera {
  return { center: cellCenterFor(cell), zoom };
}

function fallbackCamera(
  stored: StoredView,
  approximate: LatLng | null,
): AppCamera {
  if (stored.camera !== null) {
    return stored.camera;
  }
  if (stored.selectedCell !== null) {
    return cameraForCell(stored.selectedCell);
  }
  if (approximate !== null) {
    return { center: approximate, zoom: CITY_ZOOM };
  }
  return { center: WORLD_CENTER, zoom: WORLD_ZOOM };
}

export function startViewFor(
  code: string | undefined,
  stored: StoredView,
  approximate: LatLng | null = null,
): StartView {
  if (code !== undefined) {
    const urlCell = decodeCellCode(code);
    if (urlCell === null) {
      return {
        selectedCell: null,
        camera: fallbackCamera(stored, approximate),
        invalidCode: true,
        focusSearch: stored.camera === null && stored.selectedCell === null,
      };
    }
    return {
      selectedCell: urlCell,
      camera:
        stored.selectedCell === urlCell && stored.camera !== null
          ? stored.camera
          : {
              center: cellCenterFor(urlCell),
              zoom: stored.camera?.zoom ?? DEFAULT_ZOOM,
            },
      invalidCode: false,
      focusSearch: false,
    };
  }

  if (stored.selectedCell !== null) {
    return {
      selectedCell: stored.selectedCell,
      camera: stored.camera ?? cameraForCell(stored.selectedCell),
      invalidCode: false,
      focusSearch: false,
    };
  }

  if (stored.camera !== null) {
    return {
      selectedCell: null,
      camera: stored.camera,
      invalidCode: false,
      focusSearch: false,
    };
  }

  if (approximate !== null) {
    return {
      selectedCell: null,
      camera: { center: approximate, zoom: CITY_ZOOM },
      invalidCode: false,
      focusSearch: false,
    };
  }

  return {
    selectedCell: null,
    camera: { center: WORLD_CENTER, zoom: WORLD_ZOOM },
    invalidCode: false,
    focusSearch: true,
  };
}
