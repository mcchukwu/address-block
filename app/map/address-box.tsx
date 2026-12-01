import { Fragment, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { CellId } from "#spec/grid";
import { Button } from "@/ui/button";
import { useAppStore } from "../store";
import { addressFor } from "./cell-address";
import { cellBeyondMapRange } from "./map-bounds";

const COPY_FEEDBACK_MS = 1500;

interface AddressBoxProps {
  selectedCell: CellId | null;
  invalidCode: boolean;
}

export function AddressBox({ selectedCell, invalidCode }: AddressBoxProps) {
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [fallback, setFallback] = useState(false);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const dismissFirstRun = useAppStore((state) => state.dismissFirstRun);
  const address = addressFor(selectedCell);
  const words = address?.words.join(".") ?? null;
  const resolveKey = address?.base32 ?? "empty";
  const beyondMap = selectedCell !== null && cellBeyondMapRange(selectedCell);

  useEffect(() => {
    setCopied(false);
    setFallback(false);
    setNotice(null);
  }, [resolveKey]);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => {
      setCopied(false);
      setNotice(null);
    }, COPY_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (fallback && fallbackRef.current) {
      fallbackRef.current.focus();
      fallbackRef.current.select();
    }
  }, [fallback]);

  async function copyWords(): Promise<void> {
    if (words === null) {
      return;
    }
    dismissFirstRun();
    try {
      await navigator.clipboard.writeText(words);
      setFallback(false);
      setCopied(true);
      setNotice("Address copied.");
    } catch {
      setCopied(false);
      setFallback(true);
      setNotice("Copy the address from the field.");
    }
  }

  return (
    <section aria-label="Address" data-testid="address-panel">
      {words !== null && address !== null ? (
        <>
          <div className="flex min-w-0 items-center gap-2">
            <p
              data-testid="cell-address"
              className="m-0 min-w-0 flex-1 text-lg leading-6 font-semibold"
            >
              {address.words.map((word, index) => (
                <Fragment key={`${resolveKey}-${index}`}>
                  {index > 0 ? "." : null}
                  <span
                    data-testid="address-word"
                    data-word-index={index}
                    className="address-word inline-block"
                    style={{
                      animationDelay: `calc(${index} * var(--motion-stagger))`,
                    }}
                  >
                    {word}
                  </span>
                </Fragment>
              ))}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Copy address"
              data-testid="copy-address"
              data-copied={copied}
              className="size-11 shrink-0"
              onClick={() => {
                void copyWords();
              }}
            >
              {copied ? (
                <Check
                  data-testid="copy-check"
                  aria-hidden="true"
                  className="copy-check"
                />
              ) : (
                <Copy data-testid="copy-glyph" aria-hidden="true" />
              )}
            </Button>
          </div>
          <p
            data-testid="address-detail"
            className="m-0 mt-1 text-sm leading-5 text-muted-foreground"
          >
            Exact spot, 3 m square
          </p>
          {beyondMap ? (
            <p
              data-testid="address-range-note"
              className="m-0 mt-1 text-sm leading-5 text-muted-foreground"
            >
              This spot is beyond the map&apos;s range.
            </p>
          ) : null}
        </>
      ) : (
        <p
          data-testid="address-hint"
          className="m-0 truncate text-sm leading-6 text-muted-foreground"
        >
          {invalidCode
            ? "That cell address is not valid."
            : "Select a cell on the map."}
        </p>
      )}

      {fallback && words !== null ? (
        <div className="mt-2">
          <label htmlFor="copy-fallback" className="sr-only">
            Address to copy
          </label>
          <input
            ref={fallbackRef}
            id="copy-fallback"
            type="text"
            readOnly
            value={words}
            className="min-h-11 w-full rounded-sm border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </div>
      ) : null}

      <p role="status" data-testid="copy-status" className="sr-only">
        {notice}
      </p>
    </section>
  );
}
