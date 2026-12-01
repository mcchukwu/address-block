import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { cellCenterFor, type CellId } from "#spec/grid";
import { useAppStore } from "../store";
import { decodeCellCode, encodeCellCode } from "./cell-url";
import type { GoogleMapAdapter } from "./google-adapter";
import { canonicalAddressUrl } from "./share-links";
import type { StartView } from "./start-view";

export interface SelectionUrl {
  selectedCell: CellId | null;
  invalidCode: boolean;
  selectCell: (cell: CellId) => void;
  copyLink: () => string | null;
}

export function useSelectionUrl(
  code: string | undefined,
  adapter: GoogleMapAdapter | null,
  start: StartView,
  syncUrl = true,
): SelectionUrl {
  const navigate = useNavigate();
  const [selectedCell, setSelectedCell] = useState<CellId | null>(
    start.selectedCell,
  );
  const [invalidCode, setInvalidCode] = useState(start.invalidCode);
  const guard = useRef<string | null>(null);
  const started = useRef(false);
  const activeAdapter = useRef<GoogleMapAdapter | null>(null);
  const selectedRef = useRef(selectedCell);
  selectedRef.current = selectedCell;

  useEffect(() => {
    if (!adapter) {
      activeAdapter.current = null;
      return;
    }

    if (!started.current) {
      started.current = true;
      activeAdapter.current = adapter;
      setSelectedCell(start.selectedCell);
      setInvalidCode(start.invalidCode);
      adapter.setSelectedCell(start.selectedCell);
      adapter.setCenter(start.camera.center);
      adapter.setZoom(start.camera.zoom);
      if (start.selectedCell !== null) {
        useAppStore.getState().rememberSelection(start.selectedCell);
        const canonical = encodeCellCode(start.selectedCell);
        if (syncUrl && code !== canonical) {
          guard.current = canonical;
          navigate(`/${canonical}`, { replace: true });
        }
      }
      return;
    }

    if (activeAdapter.current !== adapter) {
      activeAdapter.current = adapter;
      adapter.setSelectedCell(selectedRef.current);
      return;
    }

    if (code === undefined) {
      if (!syncUrl) {
        return;
      }
      const last = useAppStore.getState().selectedCell;
      if (last === null) {
        return;
      }
      setSelectedCell(last);
      setInvalidCode(false);
      adapter.setSelectedCell(last);
      adapter.setCenter(cellCenterFor(last));
      useAppStore.getState().rememberSelection(last);
      const canonical = encodeCellCode(last);
      guard.current = canonical;
      navigate(`/${canonical}`, { replace: true });
      return;
    }
    if (guard.current !== null) {
      // A newer selection superseded this route change. Applying the older
      // code here would overwrite the cell the user just picked.
      if (guard.current !== code) {
        return;
      }
      guard.current = null;
      return;
    }
    const cell = decodeCellCode(code);
    if (cell === null) {
      setSelectedCell(null);
      setInvalidCode(true);
      adapter.setSelectedCell(null);
      return;
    }
    setSelectedCell(cell);
    setInvalidCode(false);
    adapter.setCenter(cellCenterFor(cell));
    adapter.setSelectedCell(cell);
    useAppStore.getState().rememberSelection(cell);
    const canonical = encodeCellCode(cell);
    if (code !== canonical) {
      navigate(`/${canonical}`, { replace: true });
    }
  }, [adapter, code, navigate, start, syncUrl]);

  const selectCell = useCallback(
    (cell: CellId) => {
      const next = encodeCellCode(cell);
      setSelectedCell(cell);
      setInvalidCode(false);
      adapter?.setSelectedCell(cell);
      useAppStore.getState().dismissFirstRun();
      useAppStore.getState().rememberSelection(cell);
      if (!syncUrl || code === next) {
        return;
      }
      guard.current = next;
      navigate(`/${next}`, { replace: true });
    },
    [adapter, code, navigate, syncUrl],
  );

  const copyLink = useCallback((): string | null => {
    if (selectedCell === null) {
      return null;
    }
    return canonicalAddressUrl(encodeCellCode(selectedCell));
  }, [selectedCell]);

  return { selectedCell, invalidCode, selectCell, copyLink };
}
