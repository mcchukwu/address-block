import { describe, expect, it } from "vitest";
import { cellCenterFor, cellIdFor } from "#spec/grid";
import { encodeCellCode } from "./cell-url";
import { CITY_ZOOM, startViewFor, WORLD_ZOOM } from "./start-view";

const STORED_CELL = cellIdFor({ lat: 6.5244, lng: 3.3792 });
const URL_CELL = cellIdFor({ lat: 6.6, lng: 3.5 });
const APPROXIMATE = { lat: 48.86, lng: 2.35 };

describe("start view", () => {
  it("opens at the approximate position at city zoom when nothing is stored", () => {
    const view = startViewFor(
      undefined,
      { selectedCell: null, camera: null },
      APPROXIMATE,
    );

    expect(view).toEqual({
      selectedCell: null,
      camera: { center: APPROXIMATE, zoom: CITY_ZOOM },
      invalidCode: false,
      focusSearch: false,
    });
  });

  it("opens a focused world view when there is no stored state and no position", () => {
    const view = startViewFor(undefined, {
      selectedCell: null,
      camera: null,
    });

    expect(view).toEqual({
      selectedCell: null,
      camera: { center: { lat: 0, lng: 0 }, zoom: WORLD_ZOOM },
      invalidCode: false,
      focusSearch: true,
    });
  });

  it("keeps a stored camera even when it has no selected cell", () => {
    const camera = { center: { lat: 6.53, lng: 3.39 }, zoom: 18 };

    expect(
      startViewFor(undefined, { selectedCell: null, camera }, APPROXIMATE),
    ).toEqual({
      selectedCell: null,
      camera,
      invalidCode: false,
      focusSearch: false,
    });
  });

  it("restores the stored selection and camera when there is no URL code", () => {
    const stored = {
      selectedCell: STORED_CELL,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    expect(startViewFor(undefined, stored, APPROXIMATE)).toEqual({
      selectedCell: STORED_CELL,
      camera: stored.camera,
      invalidCode: false,
      focusSearch: false,
    });
  });

  it("centers a stored selection that has no stored camera", () => {
    const view = startViewFor(
      undefined,
      { selectedCell: STORED_CELL, camera: null },
      APPROXIMATE,
    );

    expect(view).toEqual({
      selectedCell: STORED_CELL,
      camera: { center: cellCenterFor(STORED_CELL), zoom: 20 },
      invalidCode: false,
      focusSearch: false,
    });
  });

  it("prefers the URL cell over the stored selection and approximate position", () => {
    const stored = {
      selectedCell: STORED_CELL,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    const view = startViewFor(encodeCellCode(URL_CELL), stored, APPROXIMATE);

    expect(view.selectedCell).toBe(URL_CELL);
    expect(view.invalidCode).toBe(false);
    expect(view.focusSearch).toBe(false);
    expect(view.camera.center).toEqual(cellCenterFor(URL_CELL));
    expect(view.camera.zoom).toBe(18);
  });

  it("keeps the stored camera when the URL cell is the stored selection", () => {
    const stored = {
      selectedCell: STORED_CELL,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 19 },
    };

    expect(startViewFor(encodeCellCode(STORED_CELL), stored, APPROXIMATE)).toEqual(
      {
        selectedCell: STORED_CELL,
        camera: stored.camera,
        invalidCode: false,
        focusSearch: false,
      },
    );
  });

  it("keeps the stored view and flags an invalid code", () => {
    const stored = {
      selectedCell: STORED_CELL,
      camera: { center: { lat: 6.53, lng: 3.39 }, zoom: 18 },
    };

    expect(startViewFor("not-a-code", stored, APPROXIMATE)).toEqual({
      selectedCell: null,
      camera: stored.camera,
      invalidCode: true,
      focusSearch: false,
    });
  });
});
