import {
  cellBoundsFor,
  cellCenterFor,
  type CellId,
  type GridBounds,
} from "#spec/grid";
import type { LatLng } from "./types";

const EDGE_NUDGE_MARGIN_RATIO = 0.1;
export const EDGE_NUDGE_DURATION_MS = 300;

export type CompassDirection =
  | "north"
  | "north-east"
  | "east"
  | "south-east"
  | "south"
  | "south-west"
  | "west"
  | "north-west";

interface CellOffscreen {
  angle: number;
  direction: CompassDirection;
  label: string;
}

export interface SelectedCellView {
  cell: GridBounds;
  visible: boolean;
  nearEdge: boolean;
  offscreen: CellOffscreen | null;
}

const DIRECTIONS: readonly CompassDirection[] = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

export function boundsIntersect(a: GridBounds, b: GridBounds): boolean {
  return (
    a.east >= b.west &&
    a.west <= b.east &&
    a.north >= b.south &&
    a.south <= b.north
  );
}

export function boundsContain(outer: GridBounds, inner: GridBounds): boolean {
  return (
    inner.south >= outer.south &&
    inner.north <= outer.north &&
    inner.west >= outer.west &&
    inner.east <= outer.east
  );
}

export function viewportCenter(bounds: GridBounds): LatLng {
  return {
    lat: (bounds.south + bounds.north) / 2,
    lng: (bounds.west + bounds.east) / 2,
  };
}

export function bearingDegrees(from: LatLng, to: LatLng): number {
  const latitudeRadians = (((from.lat + to.lat) / 2) * Math.PI) / 180;
  const east = (to.lng - from.lng) * Math.cos(latitudeRadians);
  const north = to.lat - from.lat;
  const degrees = (Math.atan2(east, north) * 180) / Math.PI;
  return (degrees + 360) % 360;
}

export function compassDirection(degrees: number): CompassDirection {
  const normalised = ((degrees % 360) + 360) % 360;
  return DIRECTIONS[Math.round(normalised / 45) % DIRECTIONS.length];
}

export function isNearEdge(
  cellId: CellId,
  viewport: GridBounds,
  marginRatio = EDGE_NUDGE_MARGIN_RATIO,
): boolean {
  const cell = cellBoundsFor(cellId);
  if (!boundsIntersect(cell, viewport)) {
    return false;
  }
  const latitudeMargin = (viewport.north - viewport.south) * marginRatio;
  const longitudeMargin = (viewport.east - viewport.west) * marginRatio;
  return (
    cell.south - viewport.south <= latitudeMargin ||
    viewport.north - cell.north <= latitudeMargin ||
    cell.west - viewport.west <= longitudeMargin ||
    viewport.east - cell.east <= longitudeMargin
  );
}

export function selectedCellView(
  cellId: CellId,
  viewport: GridBounds,
): SelectedCellView {
  const cell = cellBoundsFor(cellId);
  const visible = boundsIntersect(cell, viewport);
  if (visible) {
    return {
      cell,
      visible,
      nearEdge: isNearEdge(cellId, viewport),
      offscreen: null,
    };
  }
  const angle = bearingDegrees(viewportCenter(viewport), cellCenterFor(cellId));
  const direction = compassDirection(angle);
  return {
    cell,
    visible,
    nearEdge: false,
    offscreen: {
      angle,
      direction,
      label: `Selected cell is off screen to the ${direction}. Center it.`,
    },
  };
}

/** Projects a cell against one or two normalized viewport parts. */
export function selectedCellViewInParts(
  cellId: CellId,
  parts: readonly GridBounds[],
): SelectedCellView | null {
  if (parts.length === 0) {
    return null;
  }
  const cellCentre = cellCenterFor(cellId);
  let nearest = parts[0];
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const part of parts) {
    if (boundsIntersect(cellBoundsFor(cellId), part)) {
      return selectedCellView(cellId, part);
    }
    const centre = viewportCenter(part);
    const distance =
      (centre.lat - cellCentre.lat) ** 2 + (centre.lng - cellCentre.lng) ** 2;
    if (distance < nearestDistance) {
      nearest = part;
      nearestDistance = distance;
    }
  }
  return selectedCellView(cellId, nearest);
}
