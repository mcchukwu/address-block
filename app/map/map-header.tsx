import { brand } from "../brand";
import { NavigationControl } from "./navigation";

export function MapHeader() {
  return (
    <header
      data-testid="map-header"
      className="pointer-events-none absolute inset-x-0 top-[calc(1rem_+_env(safe-area-inset-top))] z-30 flex items-center justify-between px-4 [&>*]:pointer-events-auto"
    >
      <NavigationControl />
      <a
        href="/"
        aria-label={`${brand.name} home`}
        className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 text-base font-semibold tracking-tight shadow-panel focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {brand.name}
      </a>
    </header>
  );
}
