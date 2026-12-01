import { create } from "zustand";
import type { CellId } from "#spec/grid";
import {
  persist,
  type PersistStorage,
  type StorageValue,
} from "zustand/middleware";
import type { MapType } from "./map/types";
import {
  addSavedPlace,
  removeSavedPlace,
  renameSavedPlace,
} from "./saved-places";
import {
  STORE_VERSION,
  defaultPersistedState,
  migratePersisted,
  normalizePersisted,
  type AppCamera,
  type ControlSide,
  type MapControlName,
  type MotionPreference,
  type PersistedState,
  type ThemePreference,
} from "./store-schema";
import { STORE_KEY } from "./storage-keys";

export { STORE_KEY } from "./storage-keys";
export { migratePersisted } from "./store-schema";

export interface AppState extends PersistedState {
  shareCoachOpen: boolean;
  setMapType: (mapType: MapType) => void;
  setGridVisible: (visible: boolean) => void;
  setGridStrength: (strength: number) => void;
  setControlVisible: (control: MapControlName, visible: boolean) => void;
  setControlSide: (control: MapControlName, side: ControlSide) => void;
  setTheme: (theme: ThemePreference) => void;
  setMotion: (motion: MotionPreference) => void;
  resetSettings: () => void;
  rememberSelection: (cell: PersistedState["selectedCell"]) => void;
  rememberCamera: (camera: AppCamera) => void;
  dismissFirstRun: () => void;
  showShareCoach: () => void;
  dismissShareCoach: () => void;
  savePlace: (cell: CellId) => void;
  renamePlace: (cell: CellId, name: string) => void;
  removePlace: (cell: CellId) => void;
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function removeRaw(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

export const storeStorage: PersistStorage<PersistedState> = {
  getItem: (name) => {
    const raw = readRaw(name);
    if (raw === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("state" in parsed)
      ) {
        return null;
      }
      const value = parsed as StorageValue<PersistedState>;
      return {
        state: value.state,
        version:
          typeof value.version === "number" ? value.version : STORE_VERSION,
      };
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    writeRaw(name, JSON.stringify(value));
  },
  removeItem: (name) => {
    removeRaw(name);
  },
};

function sameCamera(current: AppCamera | null, next: AppCamera): boolean {
  return (
    current !== null &&
    current.zoom === next.zoom &&
    current.center.lat === next.center.lat &&
    current.center.lng === next.center.lng
  );
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...defaultPersistedState(),
      shareCoachOpen: false,
      setMapType: (mapType) =>
        set((state) => ({ settings: { ...state.settings, mapType } })),
      setGridVisible: (gridVisible) =>
        set((state) => ({ settings: { ...state.settings, gridVisible } })),
      setGridStrength: (gridStrength) =>
        set((state) => ({
          settings: {
            ...state.settings,
            gridStrength: Math.min(1, Math.max(0, gridStrength)),
          },
        })),
      setControlVisible: (control, visible) =>
        set((state) => ({
          settings: {
            ...state.settings,
            controls: {
              ...state.settings.controls,
              [control]: { ...state.settings.controls[control], visible },
            },
          },
        })),
      setControlSide: (control, side) =>
        set((state) => ({
          settings: {
            ...state.settings,
            controls: {
              ...state.settings.controls,
              [control]: { ...state.settings.controls[control], side },
            },
          },
        })),
      setTheme: (theme) =>
        set((state) => ({ settings: { ...state.settings, theme } })),
      setMotion: (motion) =>
        set((state) => ({ settings: { ...state.settings, motion } })),
      resetSettings: () => {
        set({ settings: defaultPersistedState().settings });
      },
      rememberSelection: (selectedCell) => set({ selectedCell }),
      rememberCamera: (camera) =>
        set((state) =>
          sameCamera(state.camera, camera) ? state : { camera },
        ),
      dismissFirstRun: () => set({ firstRun: false }),
      showShareCoach: () =>
        set((state) =>
          state.shareCoachSeen
            ? state
            : { shareCoachSeen: true, shareCoachOpen: true },
        ),
      dismissShareCoach: () => set({ shareCoachOpen: false }),
      savePlace: (cell) =>
        set((state) => ({ saved: addSavedPlace(state.saved, cell) })),
      renamePlace: (cell, name) =>
        set((state) => ({ saved: renameSavedPlace(state.saved, cell, name) })),
      removePlace: (cell) =>
        set((state) => ({ saved: removeSavedPlace(state.saved, cell) })),
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: storeStorage,
      partialize: (state) => ({
        settings: state.settings,
        selectedCell: state.selectedCell,
        camera: state.camera,
        saved: state.saved,
        firstRun: state.firstRun,
        shareCoachSeen: state.shareCoachSeen,
      }),
      migrate: migratePersisted,
      merge: (persisted, current) =>
        persisted === undefined
          ? current
          : { ...current, ...normalizePersisted(persisted) },
    },
  ),
);
