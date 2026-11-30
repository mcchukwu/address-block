import type { LatLng } from "./types";

export class CameraAnimator {
  private frame: number | null = null;
  private token = 0;
  private applying = false;

  constructor(
    private readonly getMap: () => google.maps.Map | null,
    private readonly getCenter: () => LatLng,
    private readonly setCenterValue: (point: LatLng) => void,
    private readonly getZoom: () => number,
    private readonly setZoomValue: (zoom: number) => void,
  ) {}

  public get isApplying(): boolean {
    return this.applying;
  }

  public animateTo(center: LatLng, durationMs: number, zoom?: number): void {
    this.cancel();
    const map = this.getMap();
    if (!map || durationMs <= 0 || prefersReducedMotion()) {
      this.apply(map, center, zoom);
      return;
    }
    const start = this.getCenter();
    const startZoom = this.getZoom();
    const startedAt = performance.now();
    const token = ++this.token;
    const frame = (now: number): void => {
      if (token !== this.token || this.getMap() === null) {
        return;
      }
      const progress = Math.min(1, (now - startedAt) / durationMs);
      const eased = progress * progress * (3 - 2 * progress);
      const next = {
        lat: start.lat + (center.lat - start.lat) * eased,
        lng: start.lng + (center.lng - start.lng) * eased,
      };
      const nextZoom =
        zoom === undefined ? undefined : startZoom + (zoom - startZoom) * eased;
      this.apply(this.getMap(), next, nextZoom);
      if (progress < 1) {
        this.frame = requestAnimationFrame(frame);
      } else {
        this.frame = null;
      }
    };
    this.frame = requestAnimationFrame(frame);
  }

  public cancel(): void {
    this.token += 1;
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }

  private apply(
    map: google.maps.Map | null,
    center: LatLng,
    zoom: number | undefined,
  ): void {
    this.applying = true;
    try {
      this.setCenterValue(center);
      map?.setCenter(center);
      if (zoom !== undefined) {
        this.setZoomValue(zoom);
        map?.setZoom(zoom);
      }
    } finally {
      this.applying = false;
    }
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
