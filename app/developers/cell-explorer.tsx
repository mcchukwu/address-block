import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { encodeCellAddress } from "#spec/address";
import { cellBoundsFor, cellCenterFor, cellIdFor } from "#spec/grid";
import { CellReadout } from "./cell-readout";
import { SAMPLE_POINT } from "./content";

const COLUMNS = 12;
const ROWS = 8;
const CENTER_COLUMN = Math.floor(COLUMNS / 2);
const CENTER_ROW = Math.floor(ROWS / 2);

const originCell = cellIdFor(SAMPLE_POINT);
const originCenter = cellCenterFor(originCell);
const originBounds = cellBoundsFor(originCell);
const LAT_STEP = originBounds.north - originBounds.south;
const LNG_STEP = originBounds.east - originBounds.west;

interface Position {
  column: number;
  row: number;
}

const START: Position = { column: CENTER_COLUMN, row: CENTER_ROW };

function pointFor({ column, row }: Position) {
  return {
    lat: originCenter.lat + (CENTER_ROW - row) * LAT_STEP,
    lng: originCenter.lng + (column - CENTER_COLUMN) * LNG_STEP,
  };
}

function positionAt(event: PointerEvent<HTMLDivElement>): Position {
  const box = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  return {
    column: Math.min(COLUMNS - 1, Math.max(0, Math.floor(x * COLUMNS))),
    row: Math.min(ROWS - 1, Math.max(0, Math.floor(y * ROWS))),
  };
}

function clamp(position: Position): Position {
  return {
    column: Math.min(COLUMNS - 1, Math.max(0, position.column)),
    row: Math.min(ROWS - 1, Math.max(0, position.row)),
  };
}

export function CellExplorer() {
  const [position, setPosition] = useState<Position>(START);
  const point = pointFor(position);
  const cell = cellIdFor(point);
  const address = encodeCellAddress(cell);
  const coordinates = `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const next = { ...position };
    switch (event.key) {
      case "ArrowLeft":
        next.column -= 1;
        break;
      case "ArrowRight":
        next.column += 1;
        break;
      case "ArrowUp":
        next.row -= 1;
        break;
      case "ArrowDown":
        next.row += 1;
        break;
      case "Home":
        next.column = 0;
        next.row = 0;
        break;
      case "End":
        next.column = COLUMNS - 1;
        next.row = ROWS - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setPosition(clamp(next));
  }

  return (
    <figure
      data-testid="cell-explorer"
      className="relative m-0 w-full rounded-xl border border-border bg-card p-3 shadow-glow-sm"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 left-2 size-4 border-t border-l border-accent/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 size-4 border-t border-r border-accent/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 size-4 border-b border-l border-accent/60"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 bottom-2 size-4 border-r border-b border-accent/60"
      />

      <div className="flex items-center justify-between gap-3 px-1 pb-3">
        <span className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Cell explorer
        </span>
        <span
          data-testid="cell-explorer-coordinates"
          className="font-mono text-xs text-muted-foreground"
        >
          {coordinates}
        </span>
      </div>

      <div
        data-testid="cell-grid"
        role="group"
        aria-label="Cell explorer. Drag, tap or use the arrow keys to pick a 3 metre cell."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.focus();
          setPosition(positionAt(event));
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.buttons === 1) {
            setPosition(positionAt(event));
          }
        }}
        style={
          {
            "--cell-columns": COLUMNS,
            "--cell-rows": ROWS,
          } as CSSProperties
        }
        className="developers-cell-grid relative aspect-[12/8] w-full cursor-crosshair touch-pan-y overflow-hidden rounded-lg border border-border bg-background focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute border-2 border-accent bg-accent/20 shadow-glow-md"
          style={{
            left: `${(position.column / COLUMNS) * 100}%`,
            top: `${(position.row / ROWS) * 100}%`,
            width: `${100 / COLUMNS}%`,
            height: `${100 / ROWS}%`,
          }}
        />
      </div>

      <CellReadout address={address} cell={cell} />
    </figure>
  );
}
