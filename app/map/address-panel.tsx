import { useEffect, useRef, useState } from "react";
import {
  encodeCellAddress,
  formatBase32,
  type CellAddress,
} from "#spec/address";
import type { CellId } from "#spec/grid";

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
      className="address-panel"
      data-testid="address-panel"
    >
      <p className="panel-label">Cell address</p>

      {address ? (
        <>
          <p className="cell-address" data-testid="cell-address">
            {address.words.join(" ")}
          </p>
          {shortCode ? (
            <p className="short-code" data-testid="short-code">
              {shortCode}
            </p>
          ) : null}
        </>
      ) : invalidCode ? (
        <p className="panel-copy">
          That cell address is not valid. Select a cell on the map to get its
          cell address.
        </p>
      ) : selectedCell ? (
        <p className="panel-copy">
          The cell address is not available. Select another cell.
        </p>
      ) : (
        <p className="panel-copy">
          Select a 3 m cell on the map to get its cell address.
        </p>
      )}

      <div className="panel-actions">
        <button
          type="button"
          className="panel-button"
          disabled={!address}
          onClick={() => {
            if (address) {
              void copy(address.words.join(" "), "address", "Cell address copied.");
            }
          }}
        >
          Copy address
        </button>
        <button
          type="button"
          className="panel-button"
          disabled={!shortCode}
          onClick={() => {
            if (shortCode) {
              void copy(shortCode, "short code", "Short code copied.");
            }
          }}
        >
          Copy short code
        </button>
        <button
          type="button"
          className="panel-button"
          disabled={!link}
          onClick={() => {
            if (link) {
              void copy(link, "link", "Location link copied.");
            }
          }}
        >
          Copy link
        </button>
      </div>

      {fallback ? (
        <div className="copy-fallback">
          <label htmlFor="copy-fallback">{fallback.label}</label>
          <input
            ref={fallbackRef}
            id="copy-fallback"
            type="text"
            readOnly
            value={fallback.value}
          />
        </div>
      ) : null}

      {notice ? (
        <p className="panel-notice" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}
