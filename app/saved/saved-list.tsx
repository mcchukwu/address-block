import { useState, type FormEvent } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { addressFor } from "../map/cell-address";
import { SAVED_PLACES_LIMIT, type SavedPlace } from "../saved-places";
import { useAppStore } from "../store";

function SavedPlaceRow({
  place,
  onNavigate,
}: {
  place: SavedPlace;
  onNavigate: () => void;
}) {
  const renamePlace = useAppStore((state) => state.renamePlace);
  const removePlace = useAppStore((state) => state.removePlace);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(place.name);
  const address = addressFor(place.cell);
  const words = address?.words.join(".") ?? null;

  function startEditing(): void {
    setDraft(place.name);
    setEditing(true);
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    renamePlace(place.cell, draft);
    setEditing(false);
  }

  return (
    <li
      data-testid="saved-item"
      className="flex min-h-11 items-center gap-1 border-b border-border py-1 last:border-b-0"
    >
      {editing ? (
        <form onSubmit={submit} className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            autoFocus
            aria-label={`Name for ${place.name}`}
            value={draft}
            maxLength={80}
            className="min-h-11"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                setEditing(false);
              }
            }}
          />
          <Button type="submit" className="min-h-11 px-3">
            Save name
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cancel rename"
            className="size-11 shrink-0"
            onClick={() => setEditing(false)}
          >
            <X aria-hidden="true" />
          </Button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            {words === null ? (
              <span
                data-testid="saved-name"
                className="block px-2 text-sm font-medium break-words"
              >
                {place.name}
              </span>
            ) : (
              <Link
                to={`/${encodeURIComponent(words)}`}
                onClick={onNavigate}
                className="flex min-h-11 flex-col justify-center rounded-sm px-2 py-1 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span
                  data-testid="saved-name"
                  className="block truncate text-sm font-medium"
                >
                  {place.name}
                </span>
                {place.name === words ? null : (
                  <span className="block truncate text-xs text-muted-foreground">
                    {words}
                  </span>
                )}
              </Link>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Rename ${place.name}`}
            className="size-11 shrink-0"
            onClick={startEditing}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${place.name}`}
            className="size-11 shrink-0"
            onClick={() => removePlace(place.cell)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </>
      )}
    </li>
  );
}

export function SavedList({ onClose }: { onClose: () => void }) {
  const saved = useAppStore((state) => state.saved);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        data-testid="saved-scroll"
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain px-4 pb-3"
      >
        {saved.length === 0 ? (
          <p
            data-testid="saved-empty"
            className="py-6 text-sm text-muted-foreground"
          >
            No saved places. Select a cell and press Save.
          </p>
        ) : (
          <ul aria-label="Saved places" className="grid">
            {saved.map((place) => (
              <SavedPlaceRow
                key={place.cell}
                place={place}
                onNavigate={onClose}
              />
            ))}
          </ul>
        )}
      </div>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-popover px-4 pt-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))]">
        <p className="text-sm text-muted-foreground">
          {saved.length} of {SAVED_PLACES_LIMIT}
        </p>
        <Button type="button" className="min-h-11 px-4" onClick={onClose}>
          Close
        </Button>
      </footer>
    </div>
  );
}
