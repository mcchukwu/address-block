import { Link } from "react-router";
import { Button } from "@/ui/button";
import { SitePage } from "../site-frame";

const CELLS = 32;

export function NotFoundPage() {
  return (
    <SitePage
      testId="not-found"
      mainClassName="flex flex-1 flex-col justify-start py-10 sm:py-16 lg:justify-center"
    >
      <section className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <div className="min-w-0">
          <h1
            data-testid="page-heading"
            className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl"
          >
            This cell has no words.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
            Every 3 metre square on Earth has four. This link points to one that
            does not exist. Check the address, or open the map and pick a real
            cell.
          </p>
          <Button asChild className="mt-8 min-h-12 px-5 text-base">
            <Link to="/map" data-testid="not-found-map">
              Open the map
            </Link>
          </Button>
        </div>

        <figure
          role="img"
          aria-label="404. A 3 metre grid with a two by two block missing."
          className="m-0 w-full max-w-[22rem] justify-self-center lg:justify-self-end"
        >
          <div className="rounded-xl border border-border bg-card p-3 shadow-glow-sm">
            <div className="grid aspect-square grid-cols-6 grid-rows-6 gap-px overflow-hidden rounded-lg border border-border bg-border">
              {Array.from({ length: CELLS }, (_, index) => (
                <span key={index} aria-hidden="true" className="bg-card" />
              ))}
              <span
                aria-hidden="true"
                className="col-span-2 col-start-4 row-span-2 row-start-2 flex items-center justify-center border border-dashed border-accent bg-background shadow-glow-md"
              >
                <span className="font-mono text-sm text-accent">404</span>
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between px-1 text-xs font-medium text-muted-foreground">
              <span>3 m each</span>
              <span>one missing</span>
            </div>
          </div>
        </figure>
      </section>
    </SitePage>
  );
}
