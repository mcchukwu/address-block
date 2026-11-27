import { useEffect, useRef, useState } from "react";
import {
  encodeCellAddress,
  formatBase32,
  type CellAddress,
} from "#spec/address";
import type { CellId } from "#spec/grid";
import { Button } from "@/ui/button";

interface CopyFallback {
  label: string;
  value: string;
}

interface AddressPanelProps {
  selectedCell: CellId | null;
  invalidCode: boolean;
  copyLink: () => string | null;
}

export function AddressPanel({
  selectedCell,
  invalidCode,
  copyLink,
}: AddressPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [fallback, setFallback] = useState<CopyFallback | null>(null);
  const fallbackRef = useRef<HTMLInputElement>(null);

  let address: CellAddress | null = null;
  if (selectedCell) {
    try {
      address = encodeCellAddress(selectedCell);
    } catch {
      address = null;
    }
  }
  const shortCode = address ? formatBase32(address.base32) : null;
  const link = selectedCell ? copyLink() : null;

  useEffect(() => {
    if (fallback && fallbackRef.current) {
      fallbackRef.current.focus();
      fallbackRef.current.select();
    }
  }, [fallback]);

  async function copy(
    value: string,
    label: string,
    success: string,
  ): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setFallback(null);
      setNotice(success);
    } catch {
      setFallback({ label, value });
      setNotice(`Copy the ${label.toLowerCase()} from the field.`);
    }
  }

  return (
    <section
      aria-label="Address"
      className="absolute bottom-[calc(4rem_+_env(safe-area-inset-bottom))] left-[calc(0.75rem_+_env(safe-area-inset-left))] z-10 w-[22rem] rounded-lg bg-card p-4 shadow-panel ring-1 ring-border max-[30rem]:left-[calc(0.5rem_+_env(safe-area-inset-left))] max-[30rem]:w-[round(down,calc(100%_-_1rem_-_env(safe-area-inset-left)_-_env(safe-area-inset-right)),4px)] max-[30rem]:p-3"
      data-testid="address-panel"
    >
      <p className="m-0 text-xs tracking-[0.08em] text-muted-foreground uppercase">
        Cell address
      </p>

      {address ? (
        <>
          <p
            className="mt-1 text-lg font-semibold wrap-anywhere max-[30rem]:text-base"
            data-testid="cell-address"
          >
            {address.words.join(" ")}
          </p>
          {shortCode ? (
            <p
              className="mt-1 font-mono text-sm text-muted-foreground wrap-anywhere"
              data-testid="short-code"
            >
              {shortCode}
            </p>
          ) : null}
        </>
      ) : invalidCode ? (
        <p className="mt-1 text-sm text-muted-foreground">
          That cell address is not valid. Select a cell on the map to get its
          cell address.
        </p>
      ) : selectedCell ? (
        <p className="mt-1 text-sm text-muted-foreground">
          The cell address is not available. Select another cell.
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          Select a 3 m cell on the map to get its cell address.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 px-4"
          disabled={!address}
          onClick={() => {
            if (address) {
              void copy(address.words.join(" "), "address", "Cell address copied.");
            }
          }}
        >
          Copy address
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 px-4"
          disabled={!shortCode}
          onClick={() => {
            if (shortCode) {
              void copy(shortCode, "short code", "Short code copied.");
            }
          }}
        >
          Copy short code
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-h-11 px-4"
          disabled={!link}
          onClick={() => {
            if (link) {
              void copy(link, "link", "Location link copied.");
            }
          }}
        >
          Copy link
        </Button>
      </div>

      {fallback ? (
        <div className="mt-4">
          <label
            htmlFor="copy-fallback"
            className="mb-1 block text-xs text-muted-foreground"
          >
            {fallback.label}
          </label>
          <input
            ref={fallbackRef}
            id="copy-fallback"
            type="text"
            readOnly
            value={fallback.value}
            className="min-h-11 w-full rounded-sm border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
      ) : null}

      {notice ? (
        <p className="mt-3 text-xs text-accent" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}
