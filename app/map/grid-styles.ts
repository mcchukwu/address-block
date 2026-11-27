import type { MapType } from "./types";

interface Palette {
  grid: string;
  hoverFill: string;
  hoverStroke: string;
  selected: string;
}

const PALETTES: Record<MapType, Palette> = {
  roadmap: {
    grid: "rgba(15, 23, 42, 0.16)",
    hoverFill: "rgba(15, 23, 42, 0.14)",
    hoverStroke: "rgba(15, 23, 42, 0.55)",
    selected: "rgba(21, 128, 61, 1)",
  },
  terrain: {
    grid: "rgba(20, 83, 45, 0.22)",
    hoverFill: "rgba(20, 83, 45, 0.16)",
    hoverStroke: "rgba(20, 83, 45, 0.55)",
    selected: "rgba(21, 128, 61, 1)",
  },
  satellite: {
    grid: "rgba(255, 255, 255, 0.30)",
    hoverFill: "rgba(255, 255, 255, 0.22)",
    hoverStroke: "rgba(255, 255, 255, 0.70)",
    selected: "rgba(187, 247, 208, 1)",
  },
  hybrid: {
    grid: "rgba(187, 247, 208, 0.35)",
    hoverFill: "rgba(187, 247, 208, 0.18)",
    hoverStroke: "rgba(187, 247, 208, 0.75)",
    selected: "rgba(187, 247, 208, 1)",
  },
};

export function gridStyleFor(
  type: MapType,
  strength = 1,
): google.maps.Data.StyleOptions {
  return {
    strokeColor: PALETTES[type].grid,
    strokeOpacity: Math.min(1, Math.max(0, strength)),
    strokeWeight: 0.5,
    fillOpacity: 0,
    clickable: false,
    zIndex: 1,
  };
}

export function selectedStyleFor(type: MapType): google.maps.Data.StyleOptions {
  return {
    strokeColor: PALETTES[type].selected,
    strokeOpacity: 1,
    strokeWeight: 2.3,
    fillOpacity: 0,
    clickable: false,
    zIndex: 3,
  };
}

export function hoverStyleFor(type: MapType): google.maps.PolygonOptions {
  return {
    strokeColor: PALETTES[type].hoverStroke,
    strokeOpacity: 1,
    strokeWeight: 1,
    fillColor: PALETTES[type].hoverFill,
    fillOpacity: 1,
    clickable: false,
    zIndex: 2,
  };
}
