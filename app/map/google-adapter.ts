import type { CellId, GridBounds } from "#spec/grid";
import { CameraAnimator } from "./camera";
import { GridLayer } from "./grid-layer";
import { GridSync } from "./grid-sync";
import { loadGoogleMaps } from "./google-sdk";
import { MapEventHub } from "./map-events";
import { AuthFailureGuard, reportFailure } from "./map-failure";
import { installMapListeners } from "./map-listeners";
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
  private readonly hoverEnabled =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  private readonly events = new MapEventHub();
  private readonly camera = new CameraAnimator(
    () => this.map,
    () => this.getCenter(),
    (point) => {
      this.centerValue = point;
    },
  );
  private readonly selection = new SelectionController(
    () => this.grid,
    () => this.getBoundsParts(),
    this.camera,
  );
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
  private gridVisible = false;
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
  ): Promise<void> {
    const failure = await loadGoogleMaps(options.apiKey);
    if (failure) {
      reportFailure(this.events, failure);
      return;
    }
    if (options.signal?.aborted) return;
    try {
      this.centerValue = options.center;
      this.zoomValue = options.zoom;
      this.authFailure.install();
      const map = new google.maps.Map(el, {
        center: options.center,
        zoom: options.zoom,
        mapId: options.mapId,
        mapTypeId: options.mapType ?? this.mapType,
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
      this.map = map;
      this.mapType = toMapType(map.getMapTypeId());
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
          onZoom: () => this.cancelCameraAnimation(),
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
    } catch {
      this.map = null;
      reportFailure(this.events, "mount");
    }
  }
  public destroy(): void {
    this.cancelCameraAnimation();
    this.authFailure.remove();
    this.sync.cancel();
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
    this.centerValue = center;
    this.map?.setCenter(center);
  }
  public setZoom(zoom: number): void {
    this.cancelCameraAnimation();
    this.zoomValue = zoom;
    this.map?.setZoom(zoom);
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
  }
  public zoomBy(delta: number): void {
    this.setZoom(Math.min(25, Math.max(0, this.getZoom() + delta)));
  }
  public pixelFor(point: LatLng): { x: number; y: number } | null {
    return pixelFor(this.map, this.getCenter(), point);
  }
  public setSelectedCell(cell: CellId | null): void {
    this.selection.set(cell);
    this.selectedMarker?.setCell(cell);
  }
  public getCenter(): LatLng {
    return readCenter(this.map, this.centerValue);
  }
  public getZoom(): number {
    return readZoom(this.map, this.zoomValue);
  }
  public getBounds(): GridBounds | null {
    return readBounds(this.map);
  }
  public getBoundsParts(): GridBounds[] {
    return readBoundsParts(this.map);
  }
  public animateTo(center: LatLng, durationMs: number): void {
    this.camera.animateTo(center, durationMs);
  }
  public cancelCameraAnimation(): void {
    this.camera.cancel();
  }
  public on<K extends keyof MapEvents>(
    event: K,
    callback: (payload: MapEvents[K]) => void,
  ): () => void {
    return this.events.on(event, callback);
  }
}
