import { encodeCellAddress } from "#spec/address";
import { cellCenterFor, cellIdFor, type CellId } from "#spec/grid";

export const SAVED_PLACES_LIMIT = 200;

export interface SavedPlace {
  cell: CellId;
  name: string;
}

function defaultSavedName(cell: CellId): string {
  return encodeCellAddress(cell).words.join(".");
}

export function addSavedPlace(
  saved: SavedPlace[],
  cell: CellId,
): SavedPlace[] {
  if (
    saved.length >= SAVED_PLACES_LIMIT ||
    saved.some((place) => place.cell === cell)
  ) {
    return saved;
  }
  return [{ cell, name: defaultSavedName(cell) }, ...saved];
}

export function renameSavedPlace(
  saved: SavedPlace[],
  cell: CellId,
  name: string,
): SavedPlace[] {
  const trimmed = name.trim();
  return saved.map((place) =>
    place.cell === cell
      ? {
          ...place,
          name: trimmed.length > 0 ? trimmed : defaultSavedName(cell),
        }
      : place,
  );
}

export function removeSavedPlace(
  saved: SavedPlace[],
  cell: CellId,
): SavedPlace[] {
  return saved.filter((place) => place.cell !== cell);
}

function isCellId(value: unknown): value is CellId {
  if (typeof value !== "string") {
    return false;
  }
  try {
    return cellIdFor(cellCenterFor(value)) === value;
  } catch {
    return false;
  }
}

export function normalizeSavedPlaces(value: unknown): SavedPlace[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const saved: SavedPlace[] = [];
  const seen = new Set<CellId>();
  for (const entry of value) {
    if (saved.length >= SAVED_PLACES_LIMIT) {
      break;
    }
    if (typeof entry !== "object" || entry === null) {
      continue;
    }
    const source = entry as Record<string, unknown>;
    if (!isCellId(source.cell) || seen.has(source.cell)) {
      continue;
    }
    seen.add(source.cell);
    const name = typeof source.name === "string" ? source.name.trim() : "";
    saved.push({
      cell: source.cell,
      name: name.length > 0 ? name : defaultSavedName(source.cell),
    });
  }
  return saved;
}
