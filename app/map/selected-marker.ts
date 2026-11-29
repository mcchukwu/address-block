import { cellCenterFor, type CellId } from "#spec/grid";
import { brand } from "../brand";
import type { CameraAnimator } from "./camera";
import { advancedMarkerElement } from "./google-sdk";

const SVG_NS = "http://www.w3.org/2000/svg";
const ZOOM_TO_CELL_MS = 300;
const FLAG_PATH =
  "M10.5 5.8C15.7 4.2 19.3 7.4 24.4 5.8 26 5.3 27.5 5.1 29 5.4V17.2C27.5 16.9 26 17.1 24.4 17.6 19.3 19.2 15.7 16 10.5 17.6Z";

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

  const ground = svgShape("ellipse");
  ground.setAttribute("cx", "9");
  ground.setAttribute("cy", "36.4");
  ground.setAttribute("rx", "4.2");
  ground.setAttribute("ry", "1.3");
  ground.setAttribute("fill", "currentColor");
  ground.setAttribute("opacity", "0.25");

  const pole = svgShape("path");
  pole.setAttribute("d", "M9 5.5v30.5");
  pole.setAttribute("stroke", "currentColor");
  pole.setAttribute("stroke-width", "2.4");
  pole.setAttribute("stroke-linecap", "round");
  pole.setAttribute("fill", "none");

  const flag = svgShape("path");
  flag.setAttribute("d", FLAG_PATH);
  flag.setAttribute("fill", "currentColor");
  flag.setAttribute("data-marker-part", "flag");
  flag.setAttribute("class", "marker-flag");

  svg.append(ground, pole, flag);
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
