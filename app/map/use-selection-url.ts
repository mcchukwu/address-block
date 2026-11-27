import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { cellCenterFor, type CellId } from "#spec/grid";
import { decodeCellCode, encodeCellCode } from "./cell-url";
import type { GoogleMapAdapter } from "./google-adapter";
import type { LatLng } from "./types";

export const ABUJA_FALLBACK: LatLng = { lat: 9.05785, lng: 7.49508 };

export interface SelectionUrl {
  selectedCell: CellId | null;
  invalidCode: boolean;
  selectCell: (cell: CellId) => void;
  copyLink: () => string | null;
}

export function useSelectionUrl(
  code: string | undefined,
  adapter: GoogleMapAdapter | null,
): SelectionUrl {
  const navigate = useNavigate();
  const [selectedCell, setSelectedCell] = useState<CellId | null>(null);
  const [invalidCode, setInvalidCode] = useState(false);
  const guard = useRef<string | null>(null);

  useEffect(() => {
    if (!adapter) {
      return;
    }
    if (code === undefined) {
      setSelectedCell(null);
      setInvalidCode(false);
      adapter.setSelectedCell(null);
      adapter.setCenter(ABUJA_FALLBACK);
      return;
    }
    if (guard.current === code) {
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
    const canonical = encodeCellCode(cell);
    if (code !== canonical) {
      navigate(`/${canonical}`, { replace: true });
    }
  }, [adapter, code, navigate]);

  const selectCell = useCallback(
    (cell: CellId) => {
      const next = encodeCellCode(cell);
      setSelectedCell(cell);
      setInvalidCode(false);
      adapter?.setSelectedCell(cell);
      if (code === next) {
        return;
      }
      guard.current = next;
      navigate(`/${next}`, { replace: true });
    },
    [adapter, code, navigate],
  );

  const copyLink = useCallback((): string | null => {
    if (selectedCell === null) {
      return null;
    }
    return `${window.location.origin}/${encodeCellCode(selectedCell)}`;
  }, [selectedCell]);

  return { selectedCell, invalidCode, selectCell, copyLink };
}
