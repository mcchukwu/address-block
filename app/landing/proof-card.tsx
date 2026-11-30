import { Arrow } from "./arrow";
import type { ProofPoint } from "./content";

export function ProofCard({
  proof,
  index,
  active,
  duplicate,
  onSelect,
}: {
  proof: ProofPoint;
  index: number;
  active: boolean;
  duplicate: boolean;
  onSelect: (index: number) => void;
}) {
  return (
    <button
      type="button"
      data-proof-index={index}
      data-selected={active ? "true" : "false"}
      tabIndex={duplicate ? -1 : undefined}
      aria-pressed={duplicate ? undefined : active}
      onClick={() => onSelect(index)}
      className={`group relative flex min-h-20 w-60 shrink-0 touch-manipulation items-center gap-3 overflow-hidden rounded-lg border px-4 text-left transition-transform hover:-translate-y-1 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-0 ${
        active
          ? "proof-card-glow border-accent bg-accent/10"
          : "border-border bg-card"
      }`}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-background/60 font-mono text-xs text-accent">
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold">
        {proof.label}
      </span>
      <Arrow className="size-3 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
    </button>
  );
}
