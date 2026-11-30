import { cellCenterFor, type CellId, type GridBounds } from "#spec/grid";
import type { CameraAnimator } from "./camera";
import { EDGE_NUDGE_DURATION_MS, isNearEdge } from "./cell-view";
import type { GridLayer } from "./grid-layer";

const REVEAL_DURATION_MS = 400;

export class SelectionController {
  private selectedCell: CellId | null = null;
  private nudgedFor: CellId | null = null;

  constructor(
    private readonly getGrid: () => GridLayer | null,
    private readonly getBoundsParts: () => GridBounds[],
    private readonly camera: CameraAnimator,
    private readonly getZoom: () => number,
  ) {}

  public get cell(): CellId | null {
    return this.selectedCell;
  }

  public set(cell: CellId | null): void {
    const changed = cell !== this.selectedCell;
    this.selectedCell = cell;
    if (changed) {
      this.nudgedFor = null;
      this.camera.cancel();
    }
    this.getGrid()?.setSelectedCell(cell);
    if (changed && cell) {
      this.maybeNudge(cell);
    }
  }

  public sync(): void {
    this.getGrid()?.setSelectedCell(this.selectedCell);
  }

  public reveal(cell: CellId, zoomThreshold: number): void {
    if (this.getZoom() >= zoomThreshold) {
      return;
    }
    this.camera.animateTo(
      cellCenterFor(cell),
      REVEAL_DURATION_MS,
      zoomThreshold,
    );
  }

  public reset(): void {
    this.selectedCell = null;
    this.nudgedFor = null;
  }

  private maybeNudge(cell: CellId): void {
    if (this.nudgedFor === cell) {
      return;
    }
    const parts = this.getBoundsParts();
    if (!parts.some((part) => isNearEdge(cell, part))) {
      return;
    }
    this.nudgedFor = cell;
    this.camera.animateTo(cellCenterFor(cell), EDGE_NUDGE_DURATION_MS);
  }
}
