import { clampMapCenter, mapBoundsForSize } from "./map-bounds";
import type { LatLng } from "./types";

export class MapBounds {
  private minZoom = 0;
  private stop: (() => void) | null = null;

  constructor(private readonly getMap: () => google.maps.Map | null) {}

  public watch(map: google.maps.Map, element: HTMLElement): void {
    this.stop?.();
    this.stop = watchMapBounds(map, element, (minZoom) => {
      this.minZoom = minZoom;
    });
  }

  public destroy(): void {
    this.stop?.();
    this.stop = null;
    this.minZoom = 0;
  }

  public clampCenter(center: LatLng): LatLng {
    const map = this.getMap();
    return clampMapCenter(
      center,
      map?.getZoom() ?? 0,
      map?.getDiv().clientHeight ?? 0,
    );
  }

  public clampZoom(zoom: number): number {
    return Math.min(25, Math.max(this.minZoom, zoom));
  }
}

function watchMapBounds(
  map: google.maps.Map,
  element: HTMLElement,
  onMinZoom: (minZoom: number) => void,
): () => void {
  let active = true;
  const update = (): void => {
    if (!active) {
      return;
    }
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (width <= 0 || height <= 0) {
      return;
    }
    const bounds = mapBoundsForSize(width, height);
    map.setOptions(bounds);
    if ((map.getZoom() ?? 0) < bounds.minZoom) {
      map.setZoom(bounds.minZoom);
    }
    onMinZoom(bounds.minZoom);
  };

  update();
  if (typeof ResizeObserver === "undefined") {
    return () => {
      active = false;
    };
  }
  const observer = new ResizeObserver(update);
  observer.observe(element);
  return () => {
    active = false;
    observer.disconnect();
  };
}
