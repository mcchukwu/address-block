import type { LatLng } from "./types";

export class CameraAnimator {
  private frame: number | null = null;
  private token = 0;

  constructor(
    private readonly getMap: () => google.maps.Map | null,
    private readonly getCenter: () => LatLng,
    private readonly setValue: (point: LatLng) => void,
  ) {}

  public animateTo(center: LatLng, durationMs: number): void {
    this.cancel();
    const map = this.getMap();
    if (!map || durationMs <= 0 || prefersReducedMotion()) {
      this.setValue(center);
      map?.setCenter(center);
      return;
    }
    const start = this.getCenter();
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
      this.setValue(next);
      this.getMap()?.setCenter(next);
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
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
