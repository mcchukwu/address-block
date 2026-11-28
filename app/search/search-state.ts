import type { CellSearchIntent } from "./classify-search";
import type { PlaceSuggestion } from "./places-client";

export type SearchStatus =
  | "idle"
  | "loading"
  | "results"
  | "empty"
  | "error"
  | "offline";

export interface SearchResult {
  id: string;
  kind: "cell" | "place";
  label: string;
  detail: string;
  cell?: CellSearchIntent;
  placeId?: string;
}

export interface SearchState {
  status: SearchStatus;
  results: SearchResult[];
}

export const IDLE: SearchState = { status: "idle", results: [] };

export function cellResult(intent: CellSearchIntent): SearchResult {
  return {
    id: `cell-${intent.cellId}`,
    kind: "cell",
    label: intent.label,
    detail: intent.detail,
    cell: intent,
  };
}

export function placeResult(suggestion: PlaceSuggestion): SearchResult {
  return {
    id: `place-${suggestion.placeId}`,
    kind: "place",
    label: suggestion.label,
    detail: suggestion.detail,
    placeId: suggestion.placeId,
  };
}
