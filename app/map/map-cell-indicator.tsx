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
      className="cell-indicator"
      onClick={onActivate}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: `rotate(${angle}deg)` }}
      >
        <path d="M12 19V5" />
        <path d="m6 11 6-6 6 6" />
      </svg>
    </button>
  );
}
