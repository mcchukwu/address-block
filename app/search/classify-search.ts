import {
  decodeCellAddressBase32,
  decodeCellAddressWords,
  encodeCellAddress,
  formatBase32,
  type CellAddress,
} from "#spec/address";
import { cellIdFor, type CellId } from "#spec/grid";
import type { LatLng } from "../map/types";

type CellFormat = "words" | "base32" | "coordinates";

export interface CellSearchIntent {
  kind: "cell";
  cellId: CellId;
  address: CellAddress;
  label: string;
  detail: string;
  format: CellFormat;
}

export type SearchIntent =
  | { kind: "empty" }
  | { kind: "too-short"; query: string }
  | CellSearchIntent
  | { kind: "place"; query: string };

const COORDINATES =
  /^\s*\(?\s*(-?\d{1,3}(?:\.\d+)?)\s*(?:°)?\s*([NS])?\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*(?:°)?\s*([EW])?\s*\)?\s*$/i;

function cellIntent(
  cellId: CellId,
  format: CellFormat,
): CellSearchIntent {
  const address = encodeCellAddress(cellId);
  const label = address.words.join(".");
  return {
    kind: "cell",
    cellId,
    address,
    label,
    detail: formatBase32(address.base32),
    format,
  };
}

function coordinateIntent(input: string): CellSearchIntent | null {
  const match = COORDINATES.exec(input);
  if (!match) {
    return null;
  }
  const latValue = Number(match[1]);
  const lngValue = Number(match[3]);
  if (!Number.isFinite(latValue) || !Number.isFinite(lngValue)) {
    return null;
  }
  const latitude =
    match[2]?.toUpperCase() === "S" ? -Math.abs(latValue) : latValue;
  const longitude =
    match[4]?.toUpperCase() === "W" ? -Math.abs(lngValue) : lngValue;
  const point: LatLng = { lat: latitude, lng: longitude };
  if (
    point.lat < -90 ||
    point.lat > 90 ||
    point.lng < -180 ||
    point.lng > 180
  ) {
    return null;
  }
  try {
    return cellIntent(cellIdFor(point), "coordinates");
  } catch {
    return null;
  }
}

function base32Intent(input: string): CellSearchIntent | null {
  const compact = input.replace(/[\s-]+/g, "");
  if (
    compact.length !== 11 ||
    !/^[0-9A-Z*~$=U]+$/i.test(compact)
  ) {
    return null;
  }
  try {
    return cellIntent(decodeCellAddressBase32(compact), "base32");
  } catch {
    return null;
  }
}

function wordsIntent(input: string): CellSearchIntent | null {
  const words = input
    .replace(/[.,]/g, " ")
    .trim()
    .split(/[\s-]+/)
    .filter((word) => word.length > 0);
  if (words.length !== 4) {
    return null;
  }
  try {
    return cellIntent(decodeCellAddressWords(words.join(" ")), "words");
  } catch {
    return null;
  }
}

/**
 * Local formats never touch the network. Anything else is a Place query.
 * Invalid local-looking input falls through so Places can still find it.
 */
export function classifySearch(value: string): SearchIntent {
  const input = value.trim();
  if (input.length === 0) {
    return { kind: "empty" };
  }
  if (input.length < 3) {
    return { kind: "too-short", query: input };
  }
  const local =
    coordinateIntent(input) ??
    base32Intent(input) ??
    wordsIntent(input);
  if (local !== null) {
    return local;
  }
  return { kind: "place", query: input };
}
