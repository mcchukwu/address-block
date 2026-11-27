import { create } from "zustand";
import {
  persist,
  type PersistStorage,
  type StorageValue,
} from "zustand/middleware";
import type { MapType } from "./map/types";
import {
  STORE_VERSION,
  defaultPersistedState,
  migratePersisted,
  normalizePersisted,
  type AccentPreset,
  type AppCamera,
  type ControlSide,
  type MapControlName,
  type MotionPreference,
  type PersistedState,
  type ThemePreference,
} from "./store-schema";
import { STORE_KEY, THEME_STORAGE_KEY } from "./storage-keys";

export { STORE_KEY } from "./storage-keys";
export { migratePersisted } from "./store-schema";

export interface AppState extends PersistedState {
  setTheme: (theme: ThemePreference) => void;
  setAccent: (accent: AccentPreset) => void;
  setMapType: (mapType: MapType) => void;
  setGridVisible: (visible: boolean) => void;
  setGridStrength: (strength: number) => void;
  setControlVisible: (control: MapControlName, visible: boolean) => void;
  setControlSide: (control: MapControlName, side: ControlSide) => void;
  setMotion: (motion: MotionPreference) => void;
  resetSettings: () => void;
  rememberSelection: (cell: PersistedState["selectedCell"]) => void;
  rememberCamera: (camera: AppCamera) => void;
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

function legacyTheme(): ThemePreference | null {
  const value = readRaw(THEME_STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

function initialState(): PersistedState {
  const state = defaultPersistedState();
  const theme = legacyTheme();
  if (theme !== null) {
    state.settings.theme = theme;
  }
  return state;
}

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
      ...initialState(),
      setTheme: (theme) => {
        if (theme === "system") {
          removeRaw(THEME_STORAGE_KEY);
        } else {
          writeRaw(THEME_STORAGE_KEY, theme);
        }
        set((state) => ({ settings: { ...state.settings, theme } }));
      },
      setAccent: (accent) =>
        set((state) => ({ settings: { ...state.settings, accent } })),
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
      setMotion: (motion) =>
        set((state) => ({ settings: { ...state.settings, motion } })),
      resetSettings: () => {
        removeRaw(THEME_STORAGE_KEY);
        set({ settings: defaultPersistedState().settings });
      },
      rememberSelection: (selectedCell) => set({ selectedCell }),
      rememberCamera: (camera) =>
        set((state) =>
          sameCamera(state.camera, camera) ? state : { camera },
        ),
    }),
    {
      name: STORE_KEY,
      version: STORE_VERSION,
      storage: storeStorage,
      partialize: (state) => ({
        settings: state.settings,
        selectedCell: state.selectedCell,
        camera: state.camera,
      }),
      migrate: migratePersisted,
      merge: (persisted, current) => {
        const merged =
          persisted === undefined
            ? current
            : { ...current, ...normalizePersisted(persisted) };
        const theme = legacyTheme();
        return theme === null
          ? merged
          : { ...merged, settings: { ...merged.settings, theme } };
      },
    },
  ),
);
