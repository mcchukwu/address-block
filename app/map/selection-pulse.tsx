interface SelectionPulseProps {
  x: number;
  y: number;
}

export function SelectionPulse({ x, y }: SelectionPulseProps) {
  return (
    <div
      data-testid="selection-pulse"
      aria-hidden="true"
      className="selection-pulse pointer-events-none absolute z-10 size-11 rounded-md border-2 border-selected bg-selected/10"
      style={{ left: x, top: y }}
    />
  );
}
