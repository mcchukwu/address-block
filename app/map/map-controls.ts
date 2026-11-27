import type {
  ControlSide,
  MapControlName,
  MapControlSetting,
} from "../store-schema";

export type MapControls = Record<MapControlName, MapControlSetting>;

export function defaultMapControls(): MapControls {
  return {
    zoom: { visible: true, side: "right" },
    mapType: { visible: true, side: "right" },
  };
}

function positionFor(side: ControlSide): google.maps.ControlPosition {
  return side === "left"
    ? google.maps.ControlPosition.LEFT_TOP
    : google.maps.ControlPosition.RIGHT_TOP;
}

export function applyMapControls(
  map: google.maps.Map | null,
  controls: MapControls,
): void {
  map?.setOptions({
    zoomControl: controls.zoom.visible,
    zoomControlOptions: { position: positionFor(controls.zoom.side) },
    mapTypeControl: controls.mapType.visible,
    mapTypeControlOptions: { position: positionFor(controls.mapType.side) },
  });
}
