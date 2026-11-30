import { useEffect, useState } from "react";
import { Link } from "react-router";
import { brand } from "../brand";
import { BrandLockup } from "../brand-lockup";
import { SAMPLE_ADDRESS } from "../sample-address";
import { useAppStore } from "../store";
import { Arrow } from "./arrow";
import { CellPreview } from "./cell-preview";
import { CONTACT_URL, STEPS } from "./content";
import { LandingFooter } from "./landing-footer";
import { isReturningVisitor } from "./landing-state";
import { ProofMarquee } from "./proof-marquee";

const LINK =
  "inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:decoration-foreground";

const FOCUS =
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

const PRIMARY = `inline-flex min-h-12 items-center justify-center rounded-lg border border-transparent bg-primary px-5 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/80 ${FOCUS}`;

const SECONDARY = `inline-flex min-h-12 items-center justify-center rounded-lg border border-border bg-background px-5 text-base font-medium transition-colors hover:bg-muted ${FOCUS}`;

export function LandingPage() {
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    setReturning(isReturningVisitor(useAppStore.getState()));
  }, []);

  return (
    <div
      data-testid="landing"
      className="h-dvh overflow-x-hidden overflow-y-auto bg-background text-foreground"
    >
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 pb-[calc(2rem_+_env(safe-area-inset-bottom))] sm:px-6">
        <header className="flex min-h-11 shrink-0 items-center justify-between gap-4 pt-[calc(1.5rem_+_env(safe-area-inset-top))] pb-2">
          <Link
            to="/"
            aria-label={`${brand.name} home`}
            className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <BrandLockup className="h-8 w-auto shrink-0" />
          </Link>
          <Link
            to="/map"
            className="group inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>Open the map</span>
            <Arrow className="size-4 transition-transform duration-200 group-hover:translate-x-1 group-active:translate-x-1" />
          </Link>
        </header>

        <main>
          <section className="grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-20">
            <div className="min-w-0">
              <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Every 3 metres of Earth has a name.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-7 text-muted-foreground sm:text-xl">
                Four short words for your exact spot. Free, no account, works
                offline.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link to="/map" className={PRIMARY}>
                  {returning ? "Continue" : "Find my four words"}
                </Link>
                <Link to={`/${SAMPLE_ADDRESS}`} className={SECONDARY}>
                  Try an example
                </Link>
              </div>
              <p className="mt-8 max-w-xl border-l-2 border-accent pl-4 text-sm leading-6 text-muted-foreground">
                Streets go unnamed. Numbers are missing. &quot;Behind the
                yellow building&quot; stops working when a stranger, a new
                language or an emergency is involved.
              </p>
            </div>
            <CellPreview />
          </section>

          <section
            aria-labelledby="how-it-works"
            className="py-12 sm:py-16"
          >
            <h2
              id="how-it-works"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              How it works
            </h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-3 sm:gap-6">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-lg border border-border bg-card p-5"
                >
                  <span className="text-sm font-medium text-accent">
                    {index + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section
            aria-labelledby="proof"
            className="py-12 sm:py-16"
          >
            <h2
              id="proof"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Why it works
            </h2>
            <ProofMarquee />
          </section>

          <section
            aria-labelledby="builders"
            className="py-12 sm:py-16"
          >
            <div className="max-w-3xl">
              <h2
                id="builders"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                For builders
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
                An address field that works where there are no addresses. Embed
                the picker or use the open packages. Tell us what you need.
              </p>
              <div className="mt-6 flex flex-col gap-3 text-sm font-medium sm:flex-row sm:gap-6">
                <Link to="/embed" className={LINK}>
                  Embed the picker
                </Link>
                <a
                  href={CONTACT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                >
                  Tell us what you need
                </a>
              </div>
            </div>
          </section>
        </main>

        <LandingFooter />
      </div>
    </div>
  );
}
