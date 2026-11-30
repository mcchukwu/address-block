import { useState } from "react";
import { HERO_CELLS, HERO_CENTER_INDEX } from "./hero-cells";

export function CellPreview() {
  const [selected, setSelected] = useState(HERO_CENTER_INDEX);
  const cell = HERO_CELLS[selected];

  return (
    <figure
      data-testid="landing-cell"
      className="m-0 w-full max-w-[22rem] justify-self-center lg:justify-self-end"
    >
      <div className="relative rounded-xl border border-border bg-card p-3 shadow-glow-sm">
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
        <div
          role="group"
          aria-label="Try a cell"
          className="grid aspect-square grid-cols-3 grid-rows-3 gap-px overflow-hidden rounded-lg border border-border bg-border"
        >
          {HERO_CELLS.map((heroCell, index) => {
            const active = index === selected;
            return (
              <button
                key={heroCell.id}
                type="button"
                aria-label={`Select ${heroCell.words.join(" ")}`}
                aria-pressed={active}
                onClick={() => setSelected(index)}
                className="group relative touch-manipulation bg-card focus-visible:z-10 focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-2 border border-border/60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  style={{ opacity: active ? 0 : undefined }}
                />
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-[28%] border-2 border-accent bg-accent/20 shadow-glow-md"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute inset-[44%] rounded-full bg-accent opacity-0 transition-opacity group-hover:opacity-40 group-focus-visible:opacity-40"
                  />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between px-1">
          <span className="text-xs font-medium text-muted-foreground">
            3 m each
          </span>
          <span className="text-xs font-medium text-muted-foreground">
            Tap a square
          </span>
        </div>
      </div>

      <figcaption className="mt-5">
        <ol
          key={selected}
          aria-label="Selected address"
          data-testid="hero-words"
          className="flex min-h-20 flex-wrap content-start justify-center gap-1.5"
        >
          {cell.words.map((word, index) => (
            <li
              key={word}
              className="address-word rounded-full border border-border bg-card px-2.5 py-1.5 font-mono text-sm text-card-foreground"
              style={{
                animationDelay: `calc(${index} * var(--motion-stagger))`,
              }}
            >
              {word}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Tap a square to change the words.
        </p>
        <span aria-live="polite" className="sr-only">
          {cell.words.join(" ")}
        </span>
      </figcaption>
    </figure>
  );
}
