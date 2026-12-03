import { useRef, useState } from "react";
import { Link } from "react-router";
import { Bookmark, Map as MapIcon, Settings } from "lucide-react";
import { brand } from "../brand";
import { BrandMark } from "../brand-mark";
import { SavedList } from "../saved/saved-list";
import { SettingsBody } from "../settings/settings-body";
import {
  PRIVACY_PATH,
  REPORT_ADDRESS_URL,
  STATUS_URL,
  TERMS_PATH,
} from "../site-links";
import { Button } from "@/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/ui/dialog";
import { CONTROL_HOVER } from "./control-style";
import { MenuGlyph } from "./menu-glyph";
import { NavCard } from "./nav-card";
import { Surface } from "./surface";

const FOOTER_LINK =
  "inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

export function NavigationControl() {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  function focusTrigger(): void {
    triggerRef.current?.focus();
  }

  function openSurface(next: "saved" | "settings"): void {
    setNavOpen(false);
    if (next === "saved") {
      setSavedOpen(true);
    } else {
      setSettingsOpen(true);
    }
  }

  return (
    <>
      <Dialog open={navOpen} onOpenChange={setNavOpen}>
        <DialogTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            data-testid="nav-trigger"
            className={`relative size-11 border-border bg-card shadow-panel ${CONTROL_HOVER}`}
          >
            <MenuGlyph state="menu" />
          </Button>
        </DialogTrigger>
        <DialogContent
          data-testid="navigation"
          showCloseButton={false}
          className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none"
        >
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <DialogDescription className="sr-only">
            Places, settings and the map.
          </DialogDescription>

          <header className="flex shrink-0 items-center justify-between px-4 pt-[calc(1.5rem_+_env(safe-area-inset-top))]">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close navigation"
              data-testid="nav-close"
              className={`size-11 border-border bg-card shadow-panel ${CONTROL_HOVER}`}
              onClick={() => setNavOpen(false)}
            >
              <MenuGlyph state="close" />
            </Button>
            <BrandMark className="size-7 shrink-0 text-foreground" />
          </header>

          <div
            data-testid="nav-content"
            className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col overflow-y-auto overscroll-contain px-4 pt-6 pb-[calc(1.5rem_+_env(safe-area-inset-bottom))] sm:px-6 sm:pt-10"
          >
            <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
              Navigate
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Where next?
            </h1>
            <p className="mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
              Jump back to the map, open saved cells, or tune the grid and
              motion.
            </p>

            <nav aria-label="Main navigation" className="mt-6 sm:mt-10">
              <div
                data-testid="nav-list"
                className="grid gap-3 sm:grid-cols-3 sm:gap-4"
              >
                <NavCard
                  title="Map"
                  icon={<MapIcon aria-hidden="true" className="size-5" />}
                  testId="nav-map"
                  to="/map"
                  onClick={() => setNavOpen(false)}
                />
                <NavCard
                  title="Saved places"
                  icon={<Bookmark aria-hidden="true" className="size-5" />}
                  testId="saved-trigger"
                  onClick={() => openSurface("saved")}
                />
                <NavCard
                  title="Settings"
                  icon={<Settings aria-hidden="true" className="size-5" />}
                  testId="settings-trigger"
                  onClick={() => openSurface("settings")}
                />
              </div>
            </nav>

            <footer
              data-testid="nav-footer"
              className="mt-auto flex flex-col gap-2 pt-6 text-xs text-muted-foreground sm:flex-row-reverse sm:items-center sm:justify-between sm:pt-10"
            >
              <nav
                aria-label="Footer"
                className="flex flex-wrap gap-x-4 sm:justify-end"
              >
                <Link
                  to={PRIVACY_PATH}
                  className={FOOTER_LINK}
                  onClick={() => setNavOpen(false)}
                >
                  Privacy
                </Link>
                <Link
                  to={TERMS_PATH}
                  className={FOOTER_LINK}
                  onClick={() => setNavOpen(false)}
                >
                  Terms
                </Link>
                <a
                  href={STATUS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={FOOTER_LINK}
                  onClick={() => setNavOpen(false)}
                >
                  Status
                </a>
                <a
                  href={REPORT_ADDRESS_URL}
                  className={FOOTER_LINK}
                  onClick={() => setNavOpen(false)}
                >
                  Report an address
                </a>
              </nav>
              <p className="m-0" suppressHydrationWarning>
                © {new Date().getFullYear()} {brand.name}
              </p>
            </footer>
          </div>
        </DialogContent>
      </Dialog>

      <Surface
        open={savedOpen}
        onOpenChange={setSavedOpen}
        title="Saved places"
        description="Cells kept on this device."
        testId="saved-panel"
        onClosed={focusTrigger}
      >
        <SavedList onClose={() => setSavedOpen(false)} />
      </Surface>
      <Surface
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title="Settings"
        description="Changes apply right away and stay on this device."
        testId="settings-panel"
        onClosed={focusTrigger}
      >
        <SettingsBody onClose={() => setSettingsOpen(false)} />
      </Surface>
    </>
  );
}
