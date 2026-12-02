import { REPOSITORY_URL, SPEC_URL } from "../landing/content";
import { EYEBROW, PRIMARY, SECONDARY } from "./styles";

const FACTS = [
  { label: "Grid", value: "grid-2" },
  { label: "Address", value: "cell-address-2" },
  { label: "Licence", value: "MIT" },
] as const;

export function SpecSection() {
  return (
    <section
      id="spec"
      aria-labelledby="spec-heading"
      className="scroll-mt-6 py-12 sm:py-16"
    >
      <div className="grid gap-8 rounded-xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12">
        <div className="max-w-2xl">
          <p className={`m-0 ${EYEBROW}`}>The contract</p>
          <h2
            id="spec-heading"
            className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Frozen, versioned and open.
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            The grid and the address format are written down with shared test
            vectors. If your implementation returns the same words for the same
            cell, it speaks the spec. Read it, port it, or build on the
            TypeScript, Go and Dart packages.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={SPEC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={PRIMARY}
            >
              Read the spec
            </a>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={SECONDARY}
            >
              Source
            </a>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-3 lg:min-w-64">
          {FACTS.map((fact) => (
            <div
              key={fact.label}
              className="rounded-lg border border-border bg-background p-3"
            >
              <dt className="text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="mt-1 font-mono text-sm font-semibold break-all">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
