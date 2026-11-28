import { useCallback } from "react";
import type { CellId } from "#spec/grid";
import type { LatLng } from "../map/types";
import type { PlacesClient } from "./places-client";
import { IDLE, type SearchResult, type SearchState } from "./search-state";
import { newSessionToken } from "./session-token";

interface ResultChoiceInput {
  client: PlacesClient;
  results: SearchResult[];
  onlineRef: { current: boolean };
  tokenRef: { current: string | null };
  requestRef: { current: number };
  abortRef: { current: AbortController | null };
  onState: (state: SearchState) => void;
  onSelectCell: (cell: CellId) => void;
  onSelectPlace: (point: LatLng) => void;
  dismiss: () => void;
}

export function useResultChoice({
  client,
  results,
  onlineRef,
  tokenRef,
  requestRef,
  abortRef,
  onState,
  onSelectCell,
  onSelectPlace,
  dismiss,
}: ResultChoiceInput) {
  return useCallback(
    async (index: number): Promise<boolean> => {
      const result = results[index];
      if (!result) {
        return false;
      }
      if (result.kind === "cell" && result.cell) {
        onSelectCell(result.cell.cellId);
        tokenRef.current = null;
        dismiss();
        return true;
      }
      if (!result.placeId) {
        return false;
      }
      const token = tokenRef.current ?? newSessionToken();
      tokenRef.current = token;
      const id = ++requestRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      onState({ status: "loading", results: [] });
      try {
        const point = await client.resolve(
          result.placeId,
          token,
          controller.signal,
        );
        if (requestRef.current !== id) {
          return true;
        }
        onSelectPlace(point);
        tokenRef.current = null;
        dismiss();
        onState(IDLE);
        return true;
      } catch (error) {
        if (requestRef.current !== id) {
          return true;
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          return true;
        }
        onState({
          status: onlineRef.current ? "error" : "offline",
          results: [],
        });
        return true;
      }
    },
    [
      abortRef,
      client,
      dismiss,
      onlineRef,
      onSelectCell,
      onSelectPlace,
      onState,
      requestRef,
      results,
      tokenRef,
    ],
  );
}
