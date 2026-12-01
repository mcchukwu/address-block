import type { ReactNode } from "react";
import { SitePage } from "../site-frame";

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
    <SitePage testId="trust-page" mainClassName="w-full max-w-3xl py-8 sm:py-12">
      <h1
        data-testid="page-heading"
        className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl"
      >
        {title}
      </h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
        {intro}
      </p>
      <div className="mt-10 grid gap-10">{children}</div>
    </SitePage>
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
