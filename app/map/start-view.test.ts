import { describe, expect, it } from "vitest";
import { cellCenterFor, cellIdFor } from "#spec/grid";
import { lagosCenter } from "../config";
import { encodeCellCode } from "./cell-url";
import { lagosCamera, startViewFor } from "./start-view";

const LAGOS = cellIdFor(lagosCenter);
const LAGOS_CELL_CENTER = cellCenterFor(LAGOS);

describe("start view", () => {
  it("selects the default cell at the centre of Lagos when there is nothing stored", () => {
    const view = startViewFor(undefined, {
      selectedCell: null,
      camera: null,
    });

    expect(view).toEqual({
      selectedCell: LAGOS,
      camera: { center: LAGOS_CELL_CENTER, zoom: 20 },
      invalidCode: false,
    });
    expect(lagosCamera()).toEqual({
      center: LAGOS_CELL_CENTER,
      zoom: 20,
    });
  });

  it("centers the default cell when a camera was stored without a selection", () => {
    const view = startViewFor(undefined, {
      selectedCell: null,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    });

    expect(view).toEqual({
      selectedCell: LAGOS,
      camera: lagosCamera(),
      invalidCode: false,
    });
  });

  it("restores the stored selection and camera when there is no URL code", () => {
    const stored = {
      selectedCell: LAGOS,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    expect(startViewFor(undefined, stored)).toEqual({
      selectedCell: LAGOS,
      camera: stored.camera,
      invalidCode: false,
    });
  });

  it("prefers the URL cell over the stored selection", () => {
    const urlCell = cellIdFor({ lat: 6.6, lng: 3.5 });
    const stored = {
      selectedCell: LAGOS,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    const view = startViewFor(encodeCellCode(urlCell), stored);

    expect(view.selectedCell).toBe(urlCell);
    expect(view.invalidCode).toBe(false);
    expect(view.camera.center).toEqual(cellCenterFor(urlCell));
    expect(view.camera.zoom).toBe(18);
  });

  it("keeps the stored camera when the URL cell is the stored selection", () => {
    const stored = {
      selectedCell: LAGOS,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 19 },
    };

    expect(startViewFor(encodeCellCode(LAGOS), stored)).toEqual({
      selectedCell: LAGOS,
      camera: stored.camera,
      invalidCode: false,
    });
  });

  it("keeps the stored view and flags an invalid code", () => {
    const stored = {
      selectedCell: LAGOS,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    expect(startViewFor("not-a-code", stored)).toEqual({
      selectedCell: null,
      camera: stored.camera,
      invalidCode: true,
    });
  });

  it("defines Lagos once in config", () => {
    expect(lagosCenter).toEqual({ lat: 6.5244, lng: 3.3792 });
  });
});
