import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encodeCellAddress } from "../spec/address-2";
import { cellIdFor } from "../spec/grid-2";

const STORE_KEY = "address-block:store";
const CELL = "333854:274662";
const CELL_NAME = encodeCellAddress(CELL).words.join(".");

function cellAt(index: number): string {
  return cellIdFor({ lat: 6.6 + index * 0.0001, lng: 3.3 });
}

interface FakeStorage {
  values: Map<string, string>;
}

function installStorage(
  entries: Record<string, string> = {},
): FakeStorage {
  const values = new Map(Object.entries(entries));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
  vi.stubGlobal("localStorage", storage);
  return { values };
}

async function loadStore(entries: Record<string, string> = {}) {
  const storage = installStorage(entries);
  const module = await import("./store");
  return { ...module, storage };
}

function snapshot(state: {
  settings: unknown;
  selectedCell: unknown;
  camera: unknown;
  saved: unknown;
  firstRun: unknown;
  shareCoachSeen: unknown;
}) {
  return {
    settings: state.settings,
    selectedCell: state.selectedCell,
    camera: state.camera,
    saved: state.saved,
    firstRun: state.firstRun,
    shareCoachSeen: state.shareCoachSeen,
  };
}

const defaults = {
  settings: {
    theme: "dark",
    mapType: "roadmap",
    gridVisible: true,
    gridStrength: 1,
    controls: {
      zoom: { visible: true, side: "right" },
      mapType: { visible: true, side: "right" },
      locate: { visible: true, side: "right" },
      checkSpot: { visible: true, side: "right" },
    },
    motion: "system",
  },
  selectedCell: null,
  camera: null,
  saved: [],
  firstRun: true,
  shareCoachSeen: false,
};

describe("app store", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts from the defaults when storage is empty", async () => {
    const { useAppStore } = await loadStore();

    expect(snapshot(useAppStore.getState())).toEqual(defaults);
  });

  it("dismisses the first run story and keeps it dismissed after reload", async () => {
    const { useAppStore, storage } = await loadStore();

    expect(useAppStore.getState().firstRun).toBe(true);
    useAppStore.getState().dismissFirstRun();
    expect(useAppStore.getState().firstRun).toBe(false);
    expect(
      JSON.parse(storage.values.get(STORE_KEY) ?? "{}").state.firstRun,
    ).toBe(false);

    vi.resetModules();
    const reloaded = await loadStore(Object.fromEntries(storage.values));

    expect(reloaded.useAppStore.getState().firstRun).toBe(false);
  });

  it("shows the share coach once and remembers it after dismissal", async () => {
    const { useAppStore, storage } = await loadStore();

    expect(useAppStore.getState().shareCoachOpen).toBe(false);
    expect(useAppStore.getState().shareCoachSeen).toBe(false);

    useAppStore.getState().showShareCoach();

    expect(useAppStore.getState().shareCoachOpen).toBe(true);
    expect(useAppStore.getState().shareCoachSeen).toBe(true);
    expect(
      JSON.parse(storage.values.get(STORE_KEY) ?? "{}").state.shareCoachSeen,
    ).toBe(true);

    useAppStore.getState().dismissShareCoach();
    expect(useAppStore.getState().shareCoachOpen).toBe(false);

    useAppStore.getState().showShareCoach();
    expect(useAppStore.getState().shareCoachOpen).toBe(false);

    vi.resetModules();
    const reloaded = await loadStore(Object.fromEntries(storage.values));

    expect(reloaded.useAppStore.getState().shareCoachSeen).toBe(true);
    expect(reloaded.useAppStore.getState().shareCoachOpen).toBe(false);
  });

  it("does not show the story to a store that already has a selection", async () => {
    const { useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({
        version: 4,
        state: {
          settings: { theme: "dark" },
          selectedCell: "333854:274662",
          camera: null,
          saved: [],
        },
      }),
    });

    expect(useAppStore.getState().firstRun).toBe(false);
  });

  it("migrates a version 0 snapshot to the current schema", async () => {
    const older = {
      theme: "dark",
      accent: "blue",
      mapType: "satellite",
      gridVisible: false,
      gridStrength: 0.4,
      controls: { zoom: { visible: false, side: "left" } },
      motion: "reduced",
      selectedCell: "333854:274662",
      center: { lat: 6.5244, lng: 3.3792 },
      zoom: 18,
    };
    const { migratePersisted, useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({ version: 0, state: older }),
    });

    expect(migratePersisted(older, 0)).toEqual({
      settings: {
        theme: "dark",
        mapType: "satellite",
        gridVisible: false,
        gridStrength: 0.4,
        controls: {
          zoom: { visible: false, side: "left" },
          mapType: { visible: true, side: "right" },
          locate: { visible: true, side: "right" },
          checkSpot: { visible: true, side: "right" },
        },
        motion: "reduced",
      },
      selectedCell: "333854:274662",
      camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 18 },
      saved: [],
      firstRun: false,
      shareCoachSeen: false,
    });
    expect(snapshot(useAppStore.getState())).toEqual({
      settings: {
        theme: "dark",
        mapType: "satellite",
        gridVisible: false,
        gridStrength: 0.4,
        controls: {
          zoom: { visible: false, side: "left" },
          mapType: { visible: true, side: "right" },
          locate: { visible: true, side: "right" },
          checkSpot: { visible: true, side: "right" },
        },
        motion: "reduced",
      },
      selectedCell: "333854:274662",
      camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 18 },
      saved: [],
      firstRun: false,
      shareCoachSeen: false,
    });
  });

  it("remembers the locate and check spot controls", async () => {
    const { useAppStore, storage } = await loadStore();

    useAppStore.getState().setControlVisible("locate", false);
    useAppStore.getState().setControlVisible("checkSpot", false);

    expect(useAppStore.getState().settings.controls.locate.visible).toBe(false);
    expect(useAppStore.getState().settings.controls.checkSpot.visible).toBe(
      false,
    );
    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.settings.controls.locate.visible).toBe(false);
    expect(saved.state.settings.controls.checkSpot.visible).toBe(false);
  });

  it("keeps a stored theme and ignores accent customisation", async () => {
    const { useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({
        version: 1,
        state: {
          settings: {
            ...defaults.settings,
            theme: "dark",
            accent: "violet",
          },
          selectedCell: null,
          camera: null,
        },
      }),
    });

    expect(useAppStore.getState().settings).toEqual({
      ...defaults.settings,
      theme: "dark",
    });
  });

  it("falls back to defaults when the stored JSON is corrupt", async () => {
    const { useAppStore } = await loadStore({
      [STORE_KEY]: "{not json",
    });

    expect(snapshot(useAppStore.getState())).toEqual(defaults);
  });

  it("falls back to defaults when the stored fields are corrupt", async () => {
    const { useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({
        version: 1,
        state: {
          settings: {
            theme: "neon",
            mapType: "moon",
            gridVisible: "yes",
            gridStrength: 99,
            controls: null,
            motion: "fast",
          },
          selectedCell: 42,
          camera: { center: { lat: "north", lng: null }, zoom: "far" },
        },
      }),
    });

    expect(snapshot(useAppStore.getState())).toEqual(defaults);
  });

  it("remembers the selection and camera in storage", async () => {
    const { useAppStore, storage } = await loadStore();

    useAppStore.getState().rememberSelection("333854:274662");
    useAppStore.getState().rememberCamera({
      center: { lat: 6.5, lng: 3.3 },
      zoom: 18,
    });

    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.selectedCell).toBe("333854:274662");
    expect(saved.state.camera).toEqual({
      center: { lat: 6.5, lng: 3.3 },
      zoom: 18,
    });
  });

  it("stores the selected theme", async () => {
    const { useAppStore, storage } = await loadStore();

    useAppStore.getState().setTheme("dark");

    expect(useAppStore.getState().settings.theme).toBe("dark");
    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.settings.theme).toBe("dark");
  });

  it("resets settings to defaults but keeps the remembered state", async () => {
    const { useAppStore } = await loadStore();
    useAppStore.getState().setMapType("satellite");
    useAppStore.getState().setGridVisible(false);
    useAppStore.getState().setGridStrength(0.2);
    useAppStore.getState().setControlVisible("zoom", false);
    useAppStore.getState().setControlSide("zoom", "left");
    useAppStore.getState().setTheme("dark");
    useAppStore.getState().setMotion("reduced");
    useAppStore.getState().rememberSelection("333854:274662");
    useAppStore.getState().rememberCamera({
      center: { lat: 6.5, lng: 3.3 },
      zoom: 18,
    });
    useAppStore.getState().savePlace(CELL);

    useAppStore.getState().resetSettings();

    expect(snapshot(useAppStore.getState())).toEqual({
      ...defaults,
      selectedCell: "333854:274662",
      camera: { center: { lat: 6.5, lng: 3.3 }, zoom: 18 },
      saved: [{ cell: CELL, name: CELL_NAME }],
    });
  });

  it("keeps valid fields and defaults the rest of a current snapshot", async () => {
    const { useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({
        version: 1,
        state: {
          settings: {
            theme: "light",
            mapType: "terrain",
            gridVisible: false,
            gridStrength: 0.6,
            controls: {
              zoom: { visible: false, side: "left" },
              mapType: { visible: true, side: "right" },
            },
            motion: "full",
          },
          selectedCell: "333854:274662",
          camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 19 },
        },
      }),
    });

    expect(snapshot(useAppStore.getState())).toEqual({
      settings: {
        theme: "light",
        mapType: "terrain",
        gridVisible: false,
        gridStrength: 0.6,
        controls: {
          zoom: { visible: false, side: "left" },
          mapType: { visible: true, side: "right" },
          locate: { visible: true, side: "right" },
          checkSpot: { visible: true, side: "right" },
        },
        motion: "full",
      },
      selectedCell: "333854:274662",
      camera: { center: { lat: 6.5244, lng: 3.3792 }, zoom: 19 },
      saved: [],
      firstRun: false,
      shareCoachSeen: false,
    });
  });

  it("saves a cell under its address words", async () => {
    const { useAppStore, storage } = await loadStore();

    useAppStore.getState().savePlace(CELL);

    expect(useAppStore.getState().saved).toEqual([
      { cell: CELL, name: CELL_NAME },
    ]);
    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.saved).toEqual([{ cell: CELL, name: CELL_NAME }]);
  });

  it("renames a saved place", async () => {
    const { useAppStore, storage } = await loadStore();
    useAppStore.getState().savePlace(CELL);

    useAppStore.getState().renamePlace(CELL, "  Home  ");

    expect(useAppStore.getState().saved).toEqual([
      { cell: CELL, name: "Home" },
    ]);
    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.saved).toEqual([{ cell: CELL, name: "Home" }]);
  });

  it("removes a saved place", async () => {
    const { useAppStore, storage } = await loadStore();
    useAppStore.getState().savePlace(CELL);

    useAppStore.getState().removePlace(CELL);

    expect(useAppStore.getState().saved).toEqual([]);
    const saved = JSON.parse(storage.values.get(STORE_KEY) ?? "{}");
    expect(saved.state.saved).toEqual([]);
  });

  it("does not save the same cell twice or reset its name", async () => {
    const { useAppStore } = await loadStore();
    useAppStore.getState().savePlace(CELL);
    useAppStore.getState().renamePlace(CELL, "Home");

    useAppStore.getState().savePlace(CELL);

    expect(useAppStore.getState().saved).toEqual([
      { cell: CELL, name: "Home" },
    ]);
  });

  it("stops saving at the cap of 200 places", async () => {
    const { useAppStore, storage } = await loadStore();
    const cells = Array.from({ length: 201 }, (_, index) => cellAt(index));

    for (const cell of cells) {
      useAppStore.getState().savePlace(cell);
    }

    const saved = useAppStore.getState().saved;
    expect(saved).toHaveLength(200);
    expect(new Set(saved.map((place) => place.cell)).size).toBe(200);
    expect(saved.some((place) => place.cell === cells[200])).toBe(false);
    expect(
      JSON.parse(storage.values.get(STORE_KEY) ?? "{}").state.saved,
    ).toHaveLength(200);
  });

  it("loads saved places back from storage", async () => {
    const { useAppStore, storage } = await loadStore();
    useAppStore.getState().savePlace(CELL);
    useAppStore.getState().renamePlace(CELL, "Home");

    vi.resetModules();
    const reloaded = await loadStore(Object.fromEntries(storage.values));

    expect(reloaded.useAppStore.getState().saved).toEqual([
      { cell: CELL, name: "Home" },
    ]);
  });

  it("drops duplicate and invalid saved places from storage", async () => {
    const other = cellIdFor({ lat: 6.7, lng: 3.4 });
    const { useAppStore } = await loadStore({
      [STORE_KEY]: JSON.stringify({
        version: 2,
        state: {
          ...defaults,
          saved: [
            { cell: CELL, name: "Home" },
            { cell: CELL, name: "Duplicate" },
            { cell: "not-a-cell", name: "Broken" },
            { cell: other, name: "   " },
          ],
        },
      }),
    });

    expect(useAppStore.getState().saved).toEqual([
      { cell: CELL, name: "Home" },
      {
        cell: other,
        name: encodeCellAddress(other).words.join("."),
      },
    ]);
  });
});
