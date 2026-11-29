import { useEffect } from "react";
import { useNavigate } from "react-router";
import { cellCenterFor } from "#spec/grid";
import { useAppStore } from "../store";
import { encodeCellCode } from "./cell-url";
import type { GoogleMapAdapter } from "./google-adapter";
import { defaultCell } from "./start-view";

/** A bare map URL resumes the last cell, centers it and canonicalises the URL. */
export function useResumeSelection(
  code: string | undefined,
  adapter: GoogleMapAdapter | null,
  embedded: boolean,
): void {
  const navigate = useNavigate();

  useEffect(() => {
    if (embedded || code !== undefined) {
      return;
    }
    const last = useAppStore.getState().selectedCell ?? defaultCell();
    useAppStore.getState().rememberSelection(last);
    adapter?.setSelectedCell(last);
    adapter?.setCenter(cellCenterFor(last));
    navigate(`/${encodeCellCode(last)}`, { replace: true });
  }, [adapter, code, embedded, navigate]);
}
