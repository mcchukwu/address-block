import { ArrowUp } from "lucide-react";

interface MapCellIndicatorProps {
  angle: number;
  label: string;
  onActivate: () => void;
}

export function MapCellIndicator({
  angle,
  label,
  onActivate,
}: MapCellIndicatorProps) {
  return (
    <button
      type="button"
      data-testid="cell-indicator"
      data-angle={angle}
      aria-label={label}
      className="grid size-11 cursor-pointer place-items-center rounded-md border border-border bg-card text-accent shadow-panel transition-colors duration-[var(--motion-fast)] ease-standard hover:border-accent hover:bg-foreground/10 hover:text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      onClick={onActivate}
    >
      <ArrowUp
        aria-hidden="true"
        className="size-5 origin-center"
        style={{ transform: `rotate(${angle}deg)` }}
      />
    </button>
  );
}
