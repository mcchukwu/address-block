import { Fragment } from "react";
import type { CellAddress } from "#spec/address";
import { CopyButton } from "./copy-button";

export function CellReadout({
  address,
  cell,
}: {
  address: CellAddress;
  cell: string;
}) {
  const words = address.words.join(".");

  return (
    <>
      <div className="mt-3 grid gap-2 px-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p
            data-testid="cell-explorer-words"
            className="m-0 min-w-0 font-mono text-base leading-6 font-semibold break-all"
          >
            {address.words.map((word, index) => (
              <Fragment key={`${address.base32}-${index}`}>
                {index > 0 ? "." : null}
                <span className="address-word inline-block" data-word-index={index}>
                  {word}
                </span>
              </Fragment>
            ))}
          </p>
          <CopyButton
            value={words}
            label="Copy cell address"
            testId="copy-cell-address"
            compact
          />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="text-muted-foreground">Short code</dt>
          <dd
            data-testid="cell-explorer-base32"
            className="m-0 text-right font-mono"
          >
            {address.base32}
          </dd>
          <dt className="text-muted-foreground">Cell</dt>
          <dd
            data-testid="cell-explorer-cell"
            className="m-0 text-right font-mono"
          >
            {cell}
          </dd>
        </dl>
        <p className="m-0 text-xs leading-5 text-muted-foreground">
          Drag, tap or use the arrow keys. Each square is 3 m.
        </p>
      </div>

      <span aria-live="polite" className="sr-only">
        {words} {address.base32}
      </span>
    </>
  );
}
