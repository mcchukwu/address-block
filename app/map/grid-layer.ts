import {
  splitBoundsAtAntimeridian,
  type CellId,
  type GridBounds,
} from "#spec/grid";
import { gridLinesForBounds } from "#spec/grid-lines";
import { boundsContain } from "./cell-view";
import {
  cellPath,
  cellRing,
  expandBounds,
  toMultiLineString,
} from "./grid-geometry";
import {
  gridStyleFor,
  hoverStyleFor,
  readMapPalette,
  selectedStyleFor,
} from "./grid-styles";
import type { MapType } from "./types";

export class GridLayer {
  private readonly data = new google.maps.Data();
  private gridFeature: google.maps.Data.Feature | null = null;
  private selectedFeature: google.maps.Data.Feature | null = null;
  private hoverPolygon: google.maps.Polygon | null = null;
  private selectedCell: CellId | null = null;
  private hoveredCell: CellId | null = null;
  private visible: boolean;
  private mapType: MapType;
  private strength: number;
  private readonly zoomThreshold: number;
  private lastParts: GridBounds[] = [];
  private lastZoom = 0;
  private drawnParts: GridBounds[] = [];
  private drawnZoom = 0;

  constructor(
    private readonly map: google.maps.Map,
    options: { zoomThreshold: number; visible: boolean; mapType: MapType; strength?: number },
  ) {
    this.visible = options.visible;
    this.mapType = options.mapType;
    this.strength = options.strength ?? 1;
    this.zoomThreshold = options.zoomThreshold;
    const palette = readMapPalette(this.mapType, this.map.getDiv());
    this.data.setStyle(gridStyleFor(this.mapType, this.strength, palette));
    this.data.setMap(this.map);
  }
  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.refresh();
  }
  public setMapType(type: MapType): void {
    this.mapType = type;
    this.refresh();
  }
  public setStrength(strength: number): void {
    this.strength = Math.min(1, Math.max(0, strength));
    this.refresh();
  }
  public setSelectedCell(cell: CellId | null): void {
    this.selectedCell = cell;
    this.rebuildSelected();
  }
  public setHoveredCell(cell: CellId | null): void {
    if (cell === this.hoveredCell) {
      return;
    }
    this.hoveredCell = cell;
    this.syncHover();
  }
  public update(bounds: GridBounds, zoom: number, mapType: MapType): void {
    this.lastParts = splitBoundsAtAntimeridian(bounds);
    this.lastZoom = zoom;
    this.mapType = mapType;
    this.refresh();
  }
  public destroy(): void {
    this.data.setMap(null);
    this.hoverPolygon?.setMap(null);
    this.hoverPolygon = null;
    this.gridFeature = null;
    this.selectedFeature = null;
    this.drawnParts = [];
  }
  private syncHover(): void {
    if (!this.hoveredCell || !this.gridIsVisible()) {
      this.hoverPolygon?.setMap(null);
      return;
    }
    const path = cellPath(this.hoveredCell);
    const palette = readMapPalette(this.mapType, this.map.getDiv());
    if (!this.hoverPolygon) {
      this.hoverPolygon = new google.maps.Polygon({
        map: this.map,
        paths: path,
        ...hoverStyleFor(this.mapType, palette),
      });
      return;
    }
    this.hoverPolygon.setPaths(path);
    this.hoverPolygon.setOptions(hoverStyleFor(this.mapType, palette));
    this.hoverPolygon.setMap(this.map);
  }
  private refreshStyles(): void {
    const palette = readMapPalette(this.mapType, this.map.getDiv());
    this.data.setStyle(gridStyleFor(this.mapType, this.strength, palette));
    this.hoverPolygon?.setOptions(hoverStyleFor(this.mapType, palette));
    if (this.selectedFeature) {
      this.data.overrideStyle(this.selectedFeature, selectedStyleFor(this.mapType, palette));
    }
  }
  private refresh(): void {
    if (!this.gridIsVisible()) {
      this.data.setMap(null);
      this.hoverPolygon?.setMap(null);
      return;
    }
    this.data.setMap(this.map);
    this.refreshStyles();
    if (this.needsRebuild()) this.rebuildGrid();
    this.syncHover();
  }
  private needsRebuild(): boolean {
    if (
      this.gridFeature === null ||
      this.drawnZoom !== this.lastZoom ||
      this.drawnParts.length === 0
    ) {
      return true;
    }
    return !this.lastParts.every((part) =>
      this.drawnParts.some((drawn) => boundsContain(drawn, part)),
    );
  }
  private rebuildGrid(): void {
    if (this.gridFeature) {
      this.data.remove(this.gridFeature);
      this.gridFeature = null;
    }
    const expanded = this.lastParts.map(expandBounds);
    const coordinates = toMultiLineString(
      expanded.map((part) => gridLinesForBounds(part)),
    );
    if (coordinates.length === 0) {
      return;
    }
    const added = this.data.addGeoJson({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          id: "grid",
          properties: {},
          geometry: { type: "MultiLineString", coordinates },
        },
      ],
    });
    this.gridFeature = added[0] ?? null;
    if (this.gridFeature) {
      this.drawnParts = expanded;
      this.drawnZoom = this.lastZoom;
    }
  }
  private rebuildSelected(): void {
    if (this.selectedFeature) {
      this.data.remove(this.selectedFeature);
      this.selectedFeature = null;
    }
    if (!this.selectedCell) {
      return;
    }
    const added = this.data.addGeoJson({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          id: "selected-cell",
          properties: {},
          geometry: { type: "Polygon", coordinates: [cellRing(this.selectedCell)] },
        },
      ],
    });
    this.selectedFeature = added[0] ?? null;
    if (this.selectedFeature) {
      this.data.overrideStyle(
        this.selectedFeature,
        selectedStyleFor(this.mapType, readMapPalette(this.mapType, this.map.getDiv())),
      );
    }
  }
  private gridIsVisible(): boolean {
    return (
      this.visible &&
      this.lastZoom >= this.zoomThreshold &&
      this.lastParts.length > 0
    );
  }
}
