import { clampMapCenter, mapBoundsForSize } from "./map-bounds";
import type { MapMountOptions, MapType } from "./types";

export function createMap(
  el: HTMLElement,
  options: MapMountOptions,
  fallbackType: MapType,
): google.maps.Map {
  const bounds = mapBoundsForSize(el.clientWidth, el.clientHeight);
  const zoom = Math.max(options.zoom, bounds.minZoom);
  return new google.maps.Map(el, {
    center: clampMapCenter(options.center, zoom, el.clientHeight),
    zoom,
    minZoom: bounds.minZoom,
    restriction: bounds.restriction,
    mapId: options.mapId,
    mapTypeId: options.mapType ?? fallbackType,
    colorScheme: options.colorScheme === "dark" ? "DARK" : "LIGHT",
    // The kit owns the interactive controls; the required logo and terms stay.
    disableDefaultUI: true,
    zoomControl: false,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    clickableIcons: false,
    controlSize: 36,
  });
}
