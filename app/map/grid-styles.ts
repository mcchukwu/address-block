import type { MapType } from "./types";

export interface MapPalette {
  grid: string;
  hoverFill: string;
  hoverStroke: string;
  selected: string;
}

const TOKENS: Record<MapType, Record<keyof MapPalette, string>> = {
  roadmap: {
    grid: "--map-grid-roadmap",
    hoverFill: "--map-hover-fill-roadmap",
    hoverStroke: "--map-hover-stroke-roadmap",
    selected: "--map-selected-roadmap",
  },
  terrain: {
    grid: "--map-grid-terrain",
    hoverFill: "--map-hover-fill-terrain",
    hoverStroke: "--map-hover-stroke-terrain",
    selected: "--map-selected-terrain",
  },
  satellite: {
    grid: "--map-grid-satellite",
    hoverFill: "--map-hover-fill-satellite",
    hoverStroke: "--map-hover-stroke-satellite",
    selected: "--map-selected-satellite",
  },
  hybrid: {
    grid: "--map-grid-hybrid",
    hoverFill: "--map-hover-fill-hybrid",
    hoverStroke: "--map-hover-stroke-hybrid",
    selected: "--map-selected-hybrid",
  },
};

function readToken(style: CSSStyleDeclaration, name: string): string {
  const value = style.getPropertyValue(name).trim();
  if (value.length === 0) {
    throw new Error(`Missing map colour token ${name}`);
  }
  return value;
}

export function readMapPalette(
  type: MapType,
  element: HTMLElement = document.documentElement,
): MapPalette {
  const names = TOKENS[type];
  const style = getComputedStyle(element);
  return {
    grid: readToken(style, names.grid),
    hoverFill: readToken(style, names.hoverFill),
    hoverStroke: readToken(style, names.hoverStroke),
    selected: readToken(style, names.selected),
  };
}

export function gridStyleFor(
  type: MapType,
  strength = 1,
  palette = readMapPalette(type),
): google.maps.Data.StyleOptions {
  return {
    strokeColor: palette.grid,
    strokeOpacity: Math.min(1, Math.max(0, strength)),
    strokeWeight: 1,
    fillOpacity: 0,
    clickable: false,
    zIndex: 1,
  };
}

export function selectedStyleFor(
  type: MapType,
  palette = readMapPalette(type),
): google.maps.Data.StyleOptions {
  return {
    strokeColor: palette.selected,
    strokeOpacity: 1,
    strokeWeight: 2.3,
    fillOpacity: 0,
    clickable: false,
    zIndex: 3,
  };
}

export function hoverStyleFor(
  type: MapType,
  palette = readMapPalette(type),
): google.maps.PolygonOptions {
  return {
    strokeColor: palette.hoverStroke,
    strokeOpacity: 1,
    strokeWeight: 1,
    fillColor: palette.hoverFill,
    fillOpacity: 1,
    clickable: false,
    zIndex: 2,
  };
}
