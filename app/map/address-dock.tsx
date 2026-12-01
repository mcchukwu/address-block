import type { RefObject } from "react";
import type { CellId } from "#spec/grid";
import { useAppStore } from "../store";
import { ActionRow } from "./action-row";
import { AddressBox } from "./address-box";
import { FirstRun } from "./first-run";
import { ShareCoach } from "./share-coach";

interface AddressDockProps {
  dockRef: RefObject<HTMLElement | null>;
  selectedCell: CellId | null;
  invalidCode: boolean;
  embedded: boolean;
  onTryExample: () => void;
}

export function AddressDock({
  dockRef,
  selectedCell,
  invalidCode,
  embedded,
  onTryExample,
}: AddressDockProps) {
  const firstRun = useAppStore((state) => state.firstRun);

  return (
    <nav
      ref={dockRef}
      aria-label="Address and actions"
      data-testid="address-dock"
      className="fixed inset-x-0 bottom-0 z-40 w-full rounded-t-3xl border-t border-border bg-card pt-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))] shadow-panel lg:absolute lg:top-[calc(4.75rem_+_env(safe-area-inset-top))] lg:right-auto lg:bottom-auto lg:left-[calc(1rem_+_env(safe-area-inset-left))] lg:w-[22rem] lg:rounded-lg lg:border-t-0 lg:p-3 lg:ring-1 lg:ring-border"
    >
      <div
        data-testid="address-shell"
        className="relative ml-[calc(1rem_+_env(safe-area-inset-left))] w-[round(down,calc(100%_-_2rem_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)),4px)] lg:ml-0 lg:w-auto"
      >
        {firstRun && !embedded && !invalidCode ? (
          <FirstRun onTryExample={onTryExample} />
        ) : null}
        <AddressBox selectedCell={selectedCell} invalidCode={invalidCode} />
        <ShareCoach />
        <div
          data-testid="action-row"
          role="group"
          aria-label="Actions"
          className="mt-2 grid grid-cols-4 gap-2 empty:hidden lg:grid-cols-2"
        >
          <ActionRow selectedCell={selectedCell} />
        </div>
      </div>
    </nav>
  );
}
