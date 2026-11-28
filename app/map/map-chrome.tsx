import type { CellId } from "#spec/grid";
import { ActionRow } from "./action-row";
import { AddressBox } from "./address-box";
import { TopBar } from "./top-bar";

interface MapChromeProps {
  selectedCell: CellId | null;
  invalidCode: boolean;
}

export function MapChrome({ selectedCell, invalidCode }: MapChromeProps) {
  return (
    <>
      <TopBar />
      <div className="pointer-events-none absolute inset-x-0 top-[calc(3.75rem_+_env(safe-area-inset-top))] z-20 pt-2 md:inset-x-auto md:left-[calc(1rem_+_env(safe-area-inset-left))] md:w-[22rem] md:pt-4">
        <div
          data-testid="search-slot"
          role="search"
          aria-label="Search"
          className="pointer-events-auto ml-4 min-h-11 w-[round(down,calc(100%_-_2rem),4px)] rounded-md md:ml-0 md:w-full"
        />
        <nav
          aria-label="Address and actions"
          data-testid="address-dock"
          className="pointer-events-auto fixed bottom-[calc(6rem_+_env(safe-area-inset-bottom))] left-[calc(1rem_+_env(safe-area-inset-left))] z-20 w-[round(down,calc(100%_-_2rem_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)),4px)] md:static md:mt-2 md:w-full"
        >
          <AddressBox selectedCell={selectedCell} invalidCode={invalidCode} />
          <div
            data-testid="action-row"
            role="group"
            aria-label="Actions"
            className="mt-2 empty:hidden"
          >
            <ActionRow selectedCell={selectedCell} />
          </div>
        </nav>
      </div>
    </>
  );
}
