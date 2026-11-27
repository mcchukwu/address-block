import { Settings } from "lucide-react";
import { brand } from "../brand";
import { Button } from "@/ui/button";

export function TopBar() {
  return (
    <header
      data-testid="top-bar"
      className="absolute inset-x-0 top-0 z-30 flex h-[calc(3.75rem_+_env(safe-area-inset-top))] items-center justify-between border-b border-border bg-card/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur"
    >
      <a
        href="/"
        className="inline-flex h-11 items-center text-base font-semibold tracking-tight focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {brand.name}
      </a>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Settings"
        className="size-11"
      >
        <Settings aria-hidden="true" className="size-5" />
      </Button>
    </header>
  );
}
