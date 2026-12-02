import { CopyButton } from "./copy-button";
import { QUICK_START, SAMPLE_OUTPUT, INSTALL_TARGETS } from "./content";
import { CodeBlock } from "./code-block";
import { EYEBROW, FLAT_LINK } from "./styles";

function InstallRow({ target }: { target: (typeof INSTALL_TARGETS)[number] }) {
  return (
    <li
      data-testid={`install-${target.id}`}
      className="group -mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg px-3 py-3 transition-colors hover:bg-muted sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
    >
      <a
        href={target.url}
        target="_blank"
        rel="noopener noreferrer"
        className={`col-start-1 row-start-1 min-w-0 text-sm font-semibold sm:col-start-1 sm:row-start-1 ${FLAT_LINK}`}
      >
        {target.label}
      </a>
      <div className="col-span-2 row-start-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1">
        <code className="block overflow-x-auto rounded-sm bg-muted px-3 py-2 font-mono text-sm text-foreground">
          {target.command}
        </code>
        <p className="mt-1 text-xs text-muted-foreground">{target.detail}</p>
      </div>
      <div className="col-start-2 row-start-1 justify-self-end sm:col-start-3 sm:row-start-1">
        <CopyButton
          value={target.command}
          label={`Copy ${target.label} command`}
          testId={`copy-${target.id}`}
        />
      </div>
    </li>
  );
}

export function InstallSection() {
  return (
    <section
      id="install"
      aria-labelledby="install-heading"
      className="scroll-mt-6 py-12 sm:py-16"
    >
      <div className="max-w-3xl">
        <p className={`m-0 ${EYEBROW}`}>Packages</p>
        <h2
          id="install-heading"
          className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Install
        </h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
          One frozen spec, three packages. The grid, the address format and the
          word list ship together, so every language returns the same words for
          the same cell.
        </p>
      </div>

      <ul className="mt-8 grid gap-1 border-y border-border py-2 pl-0">
        {INSTALL_TARGETS.map((target) => (
          <InstallRow key={target.id} target={target} />
        ))}
      </ul>

      <div className="mt-8 grid min-w-0 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
        <CodeBlock
          label="quick-start.js"
          code={QUICK_START}
          testId="quick-start-snippet"
          copyTestId="copy-quick-start"
        />
        <div className="flex flex-col justify-center rounded-lg border border-border bg-card p-5">
          <p className={`m-0 ${EYEBROW}`}>Output</p>
          <p
            data-testid="quick-start-output"
            className="mt-3 font-mono text-sm leading-6 font-semibold break-all"
          >
            {SAMPLE_OUTPUT}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Four words and an eleven character short code. Both decode back to
            the same cell.
          </p>
        </div>
      </div>
    </section>
  );
}
