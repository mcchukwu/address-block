import type { RefObject } from "react";
import type { CellId } from "#spec/grid";
import { ActionRow } from "./action-row";
import { AddressBox } from "./address-box";

interface AddressDockProps {
  dockRef: RefObject<HTMLElement | null>;
  selectedCell: CellId | null;
  invalidCode: boolean;
}

export function AddressDock({
  dockRef,
  selectedCell,
  invalidCode,
}: AddressDockProps) {
  return (
    <nav
      ref={dockRef}
      aria-label="Address and actions"
      data-testid="address-dock"
      className="fixed inset-x-0 bottom-0 z-40 w-full rounded-t-3xl border-t border-border bg-card pt-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))] shadow-panel xl:absolute xl:top-[calc(4.75rem_+_env(safe-area-inset-top))] xl:right-auto xl:bottom-auto xl:left-[calc(1rem_+_env(safe-area-inset-left))] xl:w-[22rem] xl:rounded-lg xl:border-t-0 xl:p-3 xl:ring-1 xl:ring-border"
    >
      <div
        data-testid="address-shell"
        className="ml-[calc(1rem_+_env(safe-area-inset-left))] w-[round(down,calc(100%_-_2rem_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)),4px)] xl:ml-0 xl:w-auto"
      >
        <AddressBox selectedCell={selectedCell} invalidCode={invalidCode} />
        <div
          data-testid="action-row"
          role="group"
          aria-label="Actions"
          className="mt-2 grid grid-cols-4 gap-2 empty:hidden"
        >
          <ActionRow selectedCell={selectedCell} />
        </div>
      </div>
    </nav>
  );
}
