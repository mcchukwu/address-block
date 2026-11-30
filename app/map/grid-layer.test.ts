import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellIdFor, type GridBounds } from "#spec/grid";
import { GridLayer } from "./grid-layer";

const CELL = cellIdFor({ lat: 6.5244, lng: 3.3792 });
const BOUNDS: GridBounds = {
  south: 6.52,
  west: 3.37,
  north: 6.53,
  east: 3.39,
};

interface HoverPolygon {
  polygon: FakePolygon;
  map: unknown;
  paths: unknown;
}

const polygons: HoverPolygon[] = [];

class FakeData {
  public setStyle(): void {}
  public setMap(): void {}
  public addGeoJson(): Array<{ getId: () => string }> {
    return [{ getId: () => "grid" }];
  }
  public remove(): void {}
  public overrideStyle(): void {}
  public forEach(): void {}
  public contains(): boolean {
    return false;
  }
}

class FakePolygon {
  private mapValue: unknown = null;

  constructor(options: { map?: unknown; paths?: unknown }) {
    this.mapValue = options.map ?? null;
    polygons.push({
      polygon: this,
      map: this.mapValue,
      paths: options.paths,
    });
  }
  public setMap(next: unknown): void {
    this.mapValue = next;
    const entry = polygons.find((item) => item.polygon === this);
    if (entry) entry.map = next;
  }
  public setPaths(paths: unknown): void {
    const entry = polygons.find((item) => item.polygon === this);
    if (entry) entry.paths = paths;
  }
  public setOptions(): void {}
}

const map = {
  getDiv: () => ({}) as HTMLElement,
  getZoom: () => 20,
};

function installGoogle(): void {
  vi.stubGlobal("google", {
    maps: {
      Data: FakeData,
      Polygon: FakePolygon,
    },
  });
  vi.stubGlobal("getComputedStyle", () => ({
    getPropertyValue: (name: string) =>
      name.includes("opacity") ? "" : "rgba(1, 2, 3, 0.5)",
  }));
}

describe("grid hover", () => {
  beforeEach(() => {
    polygons.length = 0;
    installGoogle();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("applies a hover that arrives before the grid has bounds", () => {
    const layer = new GridLayer(map as unknown as google.maps.Map, {
      zoomThreshold: 19,
      visible: true,
      mapType: "roadmap",
    });

    layer.setHoveredCell(CELL);
    expect(polygons).toHaveLength(0);

    layer.update(BOUNDS, 20, "roadmap");

    expect(polygons.at(-1)?.map).toBe(map);
  });
});
