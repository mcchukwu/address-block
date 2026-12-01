import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Search, X } from "lucide-react";
import type { CellId } from "#spec/grid";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { mapsApiKey } from "../config";
import type { LatLng } from "../map/types";
import { track } from "../measurement/measurement";
import { createPlacesClient } from "./places-client";
import { SearchResults } from "./search-results";
import { useSearch } from "./use-search";

interface SearchBoxProps {
  onSelectCell: (cell: CellId) => void;
  onSelectPlace: (point: LatLng) => void;
  autoFocus?: boolean;
}

export function SearchBox({
  onSelectCell,
  onSelectPlace,
  autoFocus = false,
}: SearchBoxProps) {
  const [client] = useState(() =>
    createPlacesClient(mapsApiKey, fetch, (surface) =>
      track("places_request", surface),
    ),
  );
  const search = useSearch({ client, onSelectCell, onSelectPlace });
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { state, isOpen, active, setActive } = search;

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function onPointerDown(event: PointerEvent): void {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        search.dismiss();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen, search.dismiss]);

  async function choose(index: number): Promise<void> {
    const chosen = await search.choose(index);
    if (chosen) {
      inputRef.current?.focus();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      if (isOpen || state.status !== "idle" || search.query.length > 0) {
        event.preventDefault();
        search.dismiss();
        if (search.query.length > 0 && !isOpen) {
          search.setQuery("");
        }
        inputRef.current?.focus();
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        search.reopen();
        return;
      }
      if (state.results.length === 0) {
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(
        (active + step + state.results.length) % state.results.length,
      );
      return;
    }
    if (event.key === "Enter") {
      if (!isOpen) {
        event.preventDefault();
        search.reopen();
        return;
      }
      if (state.results.length > 0) {
        event.preventDefault();
        void choose(active);
      }
    }
  }

  return (
    <div
      ref={rootRef}
      data-testid="search"
      data-state={state.status}
      className="relative w-full"
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 z-10 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          id="search-input"
          data-testid="search-input"
          type="search"
          role="combobox"
          aria-label="Search"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? "search-results" : undefined}
          aria-activedescendant={
            isOpen && state.results.length > 0
              ? `search-option-${active}`
              : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder="Search address or place"
          value={search.query}
          className="h-11 min-h-11 rounded-lg border border-border bg-card pr-12 pl-10 text-base shadow-panel dark:bg-card [&::-webkit-search-cancel-button]:appearance-none"
          onChange={(event) => search.setQuery(event.target.value)}
          onKeyDown={onKeyDown}
        />
        {search.query.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Clear search"
            data-testid="search-clear"
            className="absolute top-0 right-0 size-11 rounded-lg"
            onClick={() => {
              search.setQuery("");
              inputRef.current?.focus();
            }}
          >
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      {isOpen ? (
        <SearchResults
          status={state.status}
          results={state.results}
          active={active}
          onChoose={(index) => void choose(index)}
          onRetry={search.retry}
        />
      ) : null}
    </div>
  );
}
