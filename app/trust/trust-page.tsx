import type { ReactNode } from "react";
import { Link } from "react-router";
import { brand } from "../brand";
import { BrandLockup } from "../brand-lockup";
import { LandingFooter } from "../landing/landing-footer";

const LINK =
  "inline-flex min-h-11 items-center rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

export function TrustPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div
      data-testid="trust-page"
      className="h-dvh overflow-x-hidden overflow-y-auto bg-background text-foreground"
    >
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pb-[calc(2rem_+_env(safe-area-inset-bottom))] sm:px-6">
        <header className="flex min-h-11 shrink-0 items-center justify-between gap-4 pt-[calc(1.5rem_+_env(safe-area-inset-top))] pb-2">
          <Link
            to="/"
            aria-label={`${brand.name} home`}
            className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <BrandLockup className="h-8 w-auto shrink-0" />
          </Link>
          <Link to="/map" className={LINK}>
            Open the map
          </Link>
        </header>

        <main className="py-8 sm:py-12">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
            {intro}
          </p>
          <div className="mt-10 grid gap-10">{children}</div>
        </main>

        <LandingFooter />
      </div>
    </div>
  );
}

export function TrustSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2
        id={id}
        className="text-xl font-semibold tracking-tight sm:text-2xl"
      >
        {title}
      </h2>
      <div className="mt-3 grid gap-3 text-sm leading-6 text-muted-foreground sm:text-base">
        {children}
      </div>
    </section>
  );
}
