import { toMapType, type LatLng } from "./types";
import type { MapEventHub } from "./map-events";
import type { GridLayer } from "./grid-layer";
import type { GridBounds } from "#spec/grid";

export class GridSync {
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly getMap: () => google.maps.Map | null,
    private readonly getGrid: () => GridLayer | null,
    private readonly getBounds: () => GridBounds | null,
    private readonly getCenter: () => LatLng,
    private readonly getZoom: () => number,
    private readonly events: MapEventHub,
  ) {}

  public schedule(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.refresh();
      this.events.emit("idle", {
        center: this.getCenter(),
        zoom: this.getZoom(),
      });
    }, 100);
  }

  public refresh(): void {
    const map = this.getMap();
    const grid = this.getGrid();
    const bounds = this.getBounds();
    if (!map || !grid || !bounds) {
      return;
    }
    grid.update(bounds, map.getZoom() ?? this.getZoom(), toMapType(map.getMapTypeId()));
  }

  public cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
