import { cellCenterFor, cellIdFor, type CellId } from "#spec/grid";
import { toMapType, type LatLng, type MapType } from "./map/types";

export type ThemePreference = "system" | "light" | "dark";
export type AccentPreset = "green" | "blue" | "violet";
export type MotionPreference = "system" | "reduced" | "full";
export type ControlSide = "left" | "right";
export type MapControlName = "zoom" | "mapType";

export interface MapControlSetting {
  visible: boolean;
  side: ControlSide;
}

interface Settings {
  theme: ThemePreference;
  accent: AccentPreset;
  mapType: MapType;
  gridVisible: boolean;
  gridStrength: number;
  controls: Record<MapControlName, MapControlSetting>;
  motion: MotionPreference;
}

export interface AppCamera {
  center: LatLng;
  zoom: number;
}

export interface PersistedState {
  settings: Settings;
  selectedCell: CellId | null;
  camera: AppCamera | null;
}

export const STORE_VERSION = 1;

function defaultSettings(): Settings {
  return {
    theme: "system",
    accent: "green",
    mapType: "roadmap",
    gridVisible: true,
    gridStrength: 1,
    controls: {
      zoom: { visible: true, side: "right" },
      mapType: { visible: true, side: "right" },
    },
    motion: "system",
  };
}

export function defaultPersistedState(): PersistedState {
  return { settings: defaultSettings(), selectedCell: null, camera: null };
}

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function asTheme(value: unknown): ThemePreference {
  return value === "light" || value === "dark" || value === "system"
    ? value
    : "system";
}

function asAccent(value: unknown): AccentPreset {
  return value === "blue" || value === "violet" ? value : "green";
}

function asMotion(value: unknown): MotionPreference {
  return value === "reduced" || value === "full" ? value : "system";
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asStrength(value: unknown): number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
    ? value
    : 1;
}

function asSide(value: unknown, fallback: ControlSide): ControlSide {
  return value === "left" || value === "right" ? value : fallback;
}

function asControl(
  value: unknown,
  fallback: MapControlSetting,
): MapControlSetting {
  const source = record(value);
  return {
    visible: asBoolean(source.visible, fallback.visible),
    side: asSide(source.side, fallback.side),
  };
}

function asCell(value: unknown): CellId | null {
  if (typeof value !== "string") {
    return null;
  }
  try {
    return cellIdFor(cellCenterFor(value)) === value ? value : null;
  } catch {
    return null;
  }
}

function asCamera(value: unknown): AppCamera | null {
  const source = record(value);
  const center = record(source.center);
  if (
    typeof center.lat !== "number" ||
    typeof center.lng !== "number" ||
    typeof source.zoom !== "number" ||
    !Number.isFinite(center.lat) ||
    !Number.isFinite(center.lng) ||
    !Number.isFinite(source.zoom) ||
    center.lat < -90 ||
    center.lat > 90 ||
    center.lng < -180 ||
    center.lng > 180 ||
    source.zoom < 0 ||
    source.zoom > 25
  ) {
    return null;
  }
  return {
    center: { lat: center.lat, lng: center.lng },
    zoom: source.zoom,
  };
}

export function normalizePersisted(value: unknown): PersistedState {
  const source = record(value);
  const settings = record(source.settings);
  const controls = record(settings.controls);
  const fallback = defaultSettings();
  return {
    settings: {
      theme: asTheme(settings.theme),
      accent: asAccent(settings.accent),
      mapType:
        typeof settings.mapType === "string"
          ? toMapType(settings.mapType)
          : fallback.mapType,
      gridVisible: asBoolean(settings.gridVisible, fallback.gridVisible),
      gridStrength: asStrength(settings.gridStrength),
      controls: {
        zoom: asControl(controls.zoom, fallback.controls.zoom),
        mapType: asControl(controls.mapType, fallback.controls.mapType),
      },
      motion: asMotion(settings.motion),
    },
    selectedCell: asCell(source.selectedCell),
    camera: asCamera(source.camera),
  };
}

export function migratePersisted(
  value: unknown,
  version: number,
): PersistedState {
  if (version > STORE_VERSION) {
    return defaultPersistedState();
  }
  if (version === 0) {
    const source = record(value);
    return normalizePersisted({
      settings: {
        theme: source.theme,
        accent: source.accent,
        mapType: source.mapType,
        gridVisible: source.gridVisible,
        gridStrength: source.gridStrength,
        controls: source.controls,
        motion: source.motion,
      },
      selectedCell: source.selectedCell,
      camera: { center: source.center, zoom: source.zoom },
    });
  }
  return normalizePersisted(value);
}
