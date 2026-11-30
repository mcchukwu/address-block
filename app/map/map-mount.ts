import type { MapMountOptions, MapType } from "./types";

export function createMap(
  el: HTMLElement,
  options: MapMountOptions,
  fallbackType: MapType,
): google.maps.Map {
  return new google.maps.Map(el, {
    center: options.center,
    zoom: options.zoom,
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
