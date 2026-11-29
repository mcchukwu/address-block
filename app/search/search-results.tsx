import { MapPin } from "lucide-react";
import { Button } from "@/ui/button";
import { Skeleton } from "@/ui/skeleton";
import { cn } from "@/lib/utils";
import type { SearchResult, SearchStatus } from "./search-state";

interface SearchResultsProps {
  status: SearchStatus;
  results: SearchResult[];
  active: number;
  onChoose: (index: number) => void;
  onRetry: () => void;
}

const PANEL =
  "pointer-events-auto absolute inset-x-0 top-[calc(100%_+_0.5rem)] z-40 overflow-hidden rounded-lg bg-popover p-4 text-sm text-popover-foreground shadow-panel ring-1 ring-border";

function Loading() {
  return (
    <div
      data-testid="search-loading"
      role="status"
      aria-label="Searching"
      className="grid gap-2"
    >
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

function Message({
  testId,
  children,
  action,
  tone = "muted",
}: {
  testId: string;
  children: string;
  action?: { label: string; onClick: () => void };
  tone?: "muted" | "error";
}) {
  return (
    <div
      data-testid={testId}
      role={tone === "error" ? "alert" : "status"}
      className="grid gap-2"
    >
      <p className={cn(tone === "error" && "text-destructive")}>{children}</p>
      {action ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 justify-self-start px-4"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

export function SearchResults({
  status,
  results,
  active,
  onChoose,
  onRetry,
}: SearchResultsProps) {
  if (status === "loading") {
    return (
      <div id="search-results" className={PANEL}>
        <Loading />
      </div>
    );
  }
  if (status === "empty") {
    return (
      <div id="search-results" className={PANEL}>
        <Message testId="search-empty">No places found.</Message>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div id="search-results" className={PANEL}>
        <Message
          testId="search-error"
          tone="error"
          action={{ label: "Retry", onClick: onRetry }}
        >
          Search is unavailable.
        </Message>
      </div>
    );
  }
  if (status === "offline") {
    return (
      <div id="search-results" className={PANEL}>
        <Message
          testId="search-offline"
          action={{ label: "Retry", onClick: onRetry }}
        >
          You are offline. Address searches still work.
        </Message>
      </div>
    );
  }
  if (results.length === 0) {
    return null;
  }

  return (
    <ul
      id="search-results"
      role="listbox"
      aria-label="Search results"
      className="pointer-events-auto absolute inset-x-0 top-[calc(100%_+_0.5rem)] z-40 max-h-[min(60dvh,24rem)] overflow-y-auto overscroll-y-contain rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-panel ring-1 ring-border"
    >
      {results.map((result, index) => (
        <li
          key={result.id}
          id={`search-option-${index}`}
          role="option"
          aria-selected={index === active}
          data-testid={`search-result-${result.kind}`}
          className={cn(
            "search-result flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-2",
            "hover:bg-hover aria-selected:bg-hover",
          )}
          style={{
            animationDelay: `calc(${index} * var(--motion-stagger))`,
          }}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(index)}
        >
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />
          <span className="grid min-w-0 flex-1">
            <span className="truncate font-medium">{result.label}</span>
            {result.detail ? (
              <span className="truncate text-xs text-muted-foreground">
                {result.detail}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
