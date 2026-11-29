import { cellCenterFor, cellIdFor, type CellId } from "#spec/grid";
import { lagosCenter } from "../config";
import type { AppCamera } from "../store-schema";
import { decodeCellCode } from "./cell-url";

const DEFAULT_ZOOM = 20;

export interface StartView {
  selectedCell: CellId | null;
  camera: AppCamera;
  invalidCode: boolean;
}

interface StoredView {
  selectedCell: CellId | null;
  camera: AppCamera | null;
}

export function defaultCell(): CellId {
  return cellIdFor(lagosCenter);
}

export function lagosCamera(): AppCamera {
  return {
    center: cellCenterFor(defaultCell()),
    zoom: DEFAULT_ZOOM,
  };
}

function fromStored(stored: StoredView): StartView {
  const selectedCell = stored.selectedCell ?? defaultCell();
  return {
    selectedCell,
    camera:
      stored.selectedCell === null
        ? lagosCamera()
        : (stored.camera ?? {
            center: cellCenterFor(selectedCell),
            zoom: DEFAULT_ZOOM,
          }),
    invalidCode: false,
  };
}

export function startViewFor(
  code: string | undefined,
  stored: StoredView,
): StartView {
  if (code === undefined) {
    return fromStored(stored);
  }
  const urlCell = decodeCellCode(code);
  if (urlCell === null) {
    return {
      selectedCell: null,
      camera: stored.camera ?? lagosCamera(),
      invalidCode: true,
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
  };
}
