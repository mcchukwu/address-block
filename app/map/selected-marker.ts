import { cellCenterFor, type CellId } from "#spec/grid";
import { brand } from "../brand";
import type { CameraAnimator } from "./camera";
import { advancedMarkerElement } from "./google-sdk";

const SVG_NS = "http://www.w3.org/2000/svg";
const ZOOM_TO_CELL_MS = 300;
const PIN_PATH =
  "M16 1C7.7 1 1 7.7 1 16c0 10.5 12.3 21.7 14.3 23.4a1.1 1.1 0 0 0 1.4 0C18.7 37.7 31 26.5 31 16 31 7.7 24.3 1 16 1Z";

function svgShape<K extends keyof SVGElementTagNameMap>(
  name: K,
): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, name);
}

function markerButton(): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.testid = "selected-cell-marker";
  button.setAttribute("aria-label", "Selected cell. Zoom to the cell.");
  button.className =
    "pointer-events-auto grid size-11 cursor-pointer place-items-center border-0 bg-transparent p-0 text-accent drop-shadow-md focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

  const svg = svgShape("svg");
  svg.setAttribute("viewBox", "0 0 32 40");
  svg.setAttribute("width", "32");
  svg.setAttribute("height", "40");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.dataset.brandMark = "selected-cell";

  const pin = svgShape("path");
  pin.setAttribute("d", PIN_PATH);
  pin.setAttribute("fill", "currentColor");

  const block = svgShape("rect");
  block.setAttribute("x", "9");
  block.setAttribute("y", "9");
  block.setAttribute("width", "14");
  block.setAttribute("height", "14");
  block.setAttribute("rx", "2");
  block.setAttribute("fill", "var(--card)");

  const cross = svgShape("path");
  cross.setAttribute("d", "M9 16h14M16 9v14");
  cross.setAttribute("stroke", "currentColor");
  cross.setAttribute("stroke-width", "1.3");

  svg.append(pin, block, cross);
  button.append(svg);
  return button;
}

export class SelectedMarker {
  private readonly marker: google.maps.marker.AdvancedMarkerElement;
  private readonly button: HTMLButtonElement;
  private readonly idle: google.maps.MapsEventListener;
  private cell: CellId | null = null;
  private gridVisible: boolean;
  private shown = false;

  constructor(
    private readonly map: google.maps.Map,
    private readonly camera: CameraAnimator,
    private readonly zoomThreshold: number,
    gridVisible: boolean,
  ) {
    const Marker = advancedMarkerElement();
    if (!Marker) {
      throw new Error("Advanced markers are unavailable");
    }
    this.gridVisible = gridVisible;
    this.button = markerButton();
    this.button.addEventListener("click", (event) => {
      event.stopPropagation();
      this.activate();
    });
    this.marker = new Marker({
      content: this.button,
      title: `${brand.name} selected cell`,
    });
    this.idle = this.map.addListener("idle", () => this.sync());
  }

  public setCell(cell: CellId | null): void {
    this.cell = cell;
    this.marker.position = cell === null ? null : cellCenterFor(cell);
    this.sync();
  }

  public setGridVisible(visible: boolean): void {
    this.gridVisible = visible;
    this.sync();
  }

  public destroy(): void {
    this.idle.remove();
    this.marker.map = null;
  }

  private sync(): void {
    const zoom = this.map.getZoom() ?? 0;
    const show =
      this.cell !== null &&
      (!this.gridVisible || zoom < this.zoomThreshold);
    if (show === this.shown) {
      return;
    }
    this.shown = show;
    this.marker.map = show ? this.map : null;
  }

  private activate(): void {
    const cell = this.cell;
    if (cell === null) {
      return;
    }
    if ((this.map.getZoom() ?? this.zoomThreshold) < this.zoomThreshold) {
      this.map.setZoom(this.zoomThreshold);
    }
    this.camera.animateTo(cellCenterFor(cell), ZOOM_TO_CELL_MS);
  }
}
