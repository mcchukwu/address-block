import { readMapPalette } from "./grid-styles";
import type { LatLng, MapType } from "./types";

/** The device's reported location uncertainty, drawn on the map. */
export class AccuracyCircle {
  private circle: google.maps.Circle | null = null;
  private position: LatLng | null = null;
  private radius = 0;

  constructor(private readonly getMap: () => google.maps.Map | null) {}

  public show(position: LatLng, radius: number, mapType: MapType): void {
    if (!Number.isFinite(radius) || radius <= 0) {
      return;
    }
    this.position = position;
    this.radius = radius;
    this.sync(mapType);
  }

  public restyle(mapType: MapType): void {
    this.sync(mapType);
  }

  public destroy(): void {
    this.position = null;
    this.circle?.setMap(null);
    this.circle = null;
  }

  private sync(mapType: MapType): void {
    const map = this.getMap();
    if (!map || !this.position) {
      return;
    }
    const palette = readMapPalette(mapType, map.getDiv());
    const options: google.maps.CircleOptions = {
      map,
      center: this.position,
      radius: this.radius,
      strokeColor: palette.selected,
      strokeOpacity: 0.5,
      strokeWeight: 1,
      fillColor: palette.selected,
      fillOpacity: 0.08,
      clickable: false,
      zIndex: 2,
    };
    if (this.circle) {
      this.circle.setOptions(options);
      return;
    }
    this.circle = new google.maps.Circle(options);
  }
}
