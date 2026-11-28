import { Star } from "lucide-react";
import type { CellId } from "#spec/grid";
import { Button } from "@/ui/button";
import { SAVED_PLACES_LIMIT } from "../saved-places";
import { useAppStore } from "../store";

interface SaveToggleProps {
  cell: CellId;
  onNotice: (message: string) => void;
}

export function SaveToggle({ cell, onNotice }: SaveToggleProps) {
  const saved = useAppStore((state) =>
    state.saved.some((place) => place.cell === cell),
  );
  const full = useAppStore(
    (state) => state.saved.length >= SAVED_PLACES_LIMIT,
  );
  const savePlace = useAppStore((state) => state.savePlace);
  const removePlace = useAppStore((state) => state.removePlace);

  function toggle(): void {
    if (saved) {
      removePlace(cell);
      onNotice("Removed from saved places.");
      return;
    }
    if (full) {
      onNotice(
        `Saved places are full. Remove one to save another, up to ${SAVED_PLACES_LIMIT}.`,
      );
      return;
    }
    savePlace(cell);
    onNotice("Saved to saved places.");
  }

  return (
    <Button
      type="button"
      variant={saved ? "secondary" : "outline"}
      size="lg"
      className="min-h-11 w-full gap-2 px-0"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved places" : "Save place"}
      data-testid="save-action"
      onClick={toggle}
    >
      <Star
        aria-hidden="true"
        fill={saved ? "currentColor" : "none"}
      />
    </Button>
  );
}
