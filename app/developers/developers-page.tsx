import { SPEC_URL } from "../landing/content";
import { SitePage } from "../site-frame";
import { CellExplorer } from "./cell-explorer";
import { ContactSection } from "./contact-section";
import { EmbedSection } from "./embed-section";
import { InstallSection } from "./install-section";
import { SpecSection } from "./spec-section";
import { EYEBROW, PRIMARY, SECONDARY } from "./styles";

const FACTS = [
  { value: "3 m", label: "per cell" },
  { value: "4,096", label: "words" },
  { value: "MIT", label: "licence" },
] as const;

export function DevelopersPage() {
  return (
    <SitePage testId="developers">
      <section className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <p className={`m-0 ${EYEBROW}`}>Builders and packages</p>
          <h1
            data-testid="page-heading"
            className="mt-3 text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl lg:text-6xl"
          >
            Developers
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-7 text-muted-foreground sm:text-xl">
            Every 3 m cell on Earth has four words. Put them in an address
            field, a dataset or a map of your own. The core runs offline and the
            spec is open.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href="#install" className={PRIMARY}>
              Install the packages
            </a>
            <a
              href={SPEC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={SECONDARY}
            >
              Read the spec
            </a>
          </div>
          <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3 border-t border-border pt-5">
            {FACTS.map((fact) => (
              <div key={fact.label}>
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="mt-1 text-lg font-semibold">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <CellExplorer />
      </section>

      <InstallSection />
      <EmbedSection />
      <SpecSection />
      <ContactSection />
    </SitePage>
  );
}
