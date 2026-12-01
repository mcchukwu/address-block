import type { CellId, GridBounds } from "#spec/grid";
import { AccuracyCircle } from "./accuracy-circle";
import { CameraAnimator } from "./camera";
import { GridLayer } from "./grid-layer";
import { GridSync } from "./grid-sync";
import { loadGoogleMaps } from "./google-sdk";
import { MapEventHub } from "./map-events";
import { AuthFailureGuard, reportFailure } from "./map-failure";
import { MapBounds } from "./map-bounds-watch";
import { hoverAvailable, installMapListeners } from "./map-listeners";
import { createMap } from "./map-mount";
import { pixelFor } from "./map-projection";
import { readBounds, readBoundsParts, readCenter, readZoom } from "./map-view";
import { SelectedMarker } from "./selected-marker";
import { SelectionController } from "./selection-controller";
import {
  toMapType,
  type LatLng,
  type MapEvents,
  type MapMountOptions,
  type MapType,
} from "./types";

export class GoogleMapAdapter {
  public readonly id = "google";
  private readonly hoverEnabled = hoverAvailable();
  private readonly events = new MapEventHub();
  private readonly camera = new CameraAnimator(
    () => this.map,
    () => this.getCenter(),
    (point) => { this.centerValue = point; },
    () => this.getZoom(),
    (zoom) => { this.zoomValue = zoom; },
  );
  private readonly selection = new SelectionController(
    () => this.grid,
    () => this.getBoundsParts(),
    this.camera,
    () => this.getZoom(),
  );
  private readonly accuracy = new AccuracyCircle(() => this.map);
  private readonly sync = new GridSync(
    () => this.map,
    () => this.grid,
    () => this.getBounds(),
    () => this.getCenter(),
    () => this.getZoom(),
    this.events,
  );
  private map: google.maps.Map | null = null;
  private grid: GridLayer | null = null;
  private selectedMarker: SelectedMarker | null = null;
  private readonly bounds = new MapBounds(() => this.map);
  private gridVisible = false;
  private gridZoomThreshold = 19;
  private gridStrength = 1;
  private mapType: MapType = "roadmap";
  private centerValue: LatLng = { lat: 0, lng: 0 };
  private zoomValue = 2;
  private readonly authFailure = new AuthFailureGuard(() =>
    reportFailure(this.events, "auth"),
  );
  private readonly listenerHandles: google.maps.MapsEventListener[] = [];
  public async mount(
    el: HTMLElement,
    options: MapMountOptions,
  ): Promise<boolean> {
    const failure = await loadGoogleMaps(options.apiKey);
    if (failure) {
      reportFailure(this.events, failure);
      return false;
    }
    if (options.signal?.aborted) return false;
    try {
      this.centerValue = options.center;
      this.zoomValue = options.zoom;
      this.gridZoomThreshold = options.gridZoomThreshold;
      this.authFailure.install();
      const map = createMap(el, options, this.mapType);
      this.map = map;
      this.mapType = toMapType(map.getMapTypeId());
      this.bounds.watch(map, el);
      this.listenerHandles.push(
        ...installMapListeners(map, {
          hoverEnabled: this.hoverEnabled,
          onIdle: () => this.sync.schedule(),
          onClick: (point) => this.events.emit("click", point),
          onMapType: (type) => {
            this.grid?.setMapType(type);
            this.sync.refresh();
            this.events.emit("mapTypeChanged", type);
          },
          onHover: (cell) => this.grid?.setHoveredCell(cell),
          onDrag: () => this.cancelCameraAnimation(),
          onZoom: () => {
            if (!this.camera.isApplying) {
              this.cancelCameraAnimation();
            }
          },
        }),
      );
      this.grid = new GridLayer(map, {
        zoomThreshold: options.gridZoomThreshold,
        visible: this.gridVisible,
        mapType: toMapType(map.getMapTypeId()),
        strength: this.gridStrength,
      });
      this.selectedMarker = new SelectedMarker(
        map, this.camera, options.gridZoomThreshold, this.gridVisible,
      );
      this.selection.sync();
      this.selectedMarker.setCell(this.selection.cell);
      this.sync.refresh();
      this.events.emit("ready", undefined);
      return true;
    } catch {
      this.map = null;
      reportFailure(this.events, "mount");
      return false;
    }
  }
  public destroy(): void {
    this.cancelCameraAnimation();
    this.authFailure.remove();
    this.sync.cancel();
    this.bounds.destroy();
    this.accuracy.destroy();
    for (const handle of this.listenerHandles) {
      handle.remove();
    }
    this.listenerHandles.length = 0;
    this.grid?.destroy();
    this.grid = null;
    this.selectedMarker?.destroy();
    this.selectedMarker = null;
    this.selection.reset();
    this.map = null;
    this.events.clear();
  }
  public setCenter(center: LatLng): void {
    this.cancelCameraAnimation();
    const next = this.bounds.clampCenter(center);
    this.centerValue = next;
    this.map?.setCenter(next);
  }
  public setZoom(zoom: number): void {
    this.cancelCameraAnimation();
    const next = this.bounds.clampZoom(zoom);
    this.zoomValue = next;
    this.map?.setZoom(next);
  }
  public setGridVisible(visible: boolean): void {
    this.gridVisible = visible;
    this.grid?.setVisible(visible);
    this.selectedMarker?.setGridVisible(visible);
  }
  public setGridStrength(strength: number): void {
    this.gridStrength = Math.min(1, Math.max(0, strength));
    this.grid?.setStrength(this.gridStrength);
  }
  public setMapType(type: MapType): void {
    this.mapType = type;
    if (this.map !== null && this.map.getMapTypeId() !== type) {
      this.map.setMapTypeId(type);
    }
    this.grid?.setMapType(type);
    this.sync.refresh();
    this.accuracy.restyle(type);
  }
  public zoomBy(delta: number): void {
    this.setZoom(this.getZoom() + delta);
  }
  public pixelFor(point: LatLng): { x: number; y: number } | null {
    return pixelFor(this.map, this.getCenter(), point);
  }
  public setSelectedCell(cell: CellId | null): void {
    this.selection.set(cell);
    this.selectedMarker?.setCell(cell);
  }
  public revealCell(cell: CellId): void {
    this.selection.reveal(cell, this.gridZoomThreshold);
  }
  public showAccuracy(position: LatLng, radius: number): void {
    this.accuracy.show(position, radius, this.mapType);
  }
  public getCenter(): LatLng { return readCenter(this.map, this.centerValue); }
  public getZoom(): number { return readZoom(this.map, this.zoomValue); }
  public getBounds(): GridBounds | null { return readBounds(this.map); }
  public getBoundsParts(): GridBounds[] { return readBoundsParts(this.map); }
  public animateTo(center: LatLng, durationMs: number): void {
    this.camera.animateTo(center, durationMs);
  }
  public cancelCameraAnimation(): void { this.camera.cancel(); }
  public on<K extends keyof MapEvents>(
    event: K,
    callback: (payload: MapEvents[K]) => void,
  ): () => void {
    return this.events.on(event, callback);
  }
}
