import { brand } from "../brand";
import { BrandMark } from "../brand-mark";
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
        data-testid="brand-home"
        className="group inline-flex h-11 w-11 shrink-0 items-center justify-end focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          data-testid="brand-surface"
          className="flex size-7 items-center justify-center bg-card text-foreground shadow-panel ring-1 ring-border transition-all group-hover:bg-hover group-hover:text-foreground dark:group-hover:bg-hover"
        >
          <BrandMark className="size-full" />
        </span>
      </a>
    </header>
  );
}
