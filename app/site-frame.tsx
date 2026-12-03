import type { ReactNode } from "react";
import { Link } from "react-router";
import { brand } from "./brand";
import { BrandLockup } from "./brand-lockup";
import { Arrow } from "./landing/arrow";
import {
  PRIVACY_PATH,
  REPORT_ADDRESS_URL,
  REPOSITORY_URL,
  SPEC_URL,
  STATUS_URL,
  TERMS_PATH,
} from "./site-links";

const CONTAINER =
  "mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 pb-[calc(2rem_+_env(safe-area-inset-bottom))] sm:px-6";

const FOCUS =
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-ring";

const FOOTER_LINK =
  "inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline";

function SiteHeader() {
  return (
    <header
      data-testid="site-header"
      className="flex min-h-11 shrink-0 items-center justify-between gap-4 pt-[calc(1.5rem_+_env(safe-area-inset-top))] pb-2"
    >
      <Link
        to="/"
        aria-label={`${brand.name} home`}
        data-testid="site-logo"
        className={`inline-flex min-h-11 items-center rounded-md ${FOCUS}`}
      >
        <BrandLockup className="h-8 w-auto shrink-0" />
      </Link>
      <Link
        to="/map"
        className={`group inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}
      >
        <span>Open the map</span>
        <Arrow
          testId="open-map-arrow"
          className="size-4 transition-transform duration-200 group-hover:translate-x-1 group-active:translate-x-1"
        />
      </Link>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer
      aria-label="Site"
      data-testid="site-footer"
      className="mt-auto flex flex-col gap-4 pt-12 pb-4 text-sm text-muted-foreground sm:flex-row-reverse sm:items-center sm:justify-between"
    >
      <nav
        aria-label="Footer"
        className="flex flex-wrap gap-x-5 gap-y-2 sm:justify-end"
      >
        <Link to={PRIVACY_PATH} className={FOOTER_LINK}>
          Privacy
        </Link>
        <Link to={TERMS_PATH} className={FOOTER_LINK}>
          Terms
        </Link>
        <Link to="/developers" className={FOOTER_LINK}>
          Developers
        </Link>
        <a
          href={STATUS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={FOOTER_LINK}
        >
          Status
        </a>
        <a
          href={SPEC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={FOOTER_LINK}
        >
          Spec
        </a>
        <a
          href={REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={FOOTER_LINK}
        >
          Source
        </a>
        <a href={REPORT_ADDRESS_URL} className={FOOTER_LINK}>
          Report an address
        </a>
      </nav>
      <p className="m-0" suppressHydrationWarning>
        © {new Date().getFullYear()} {brand.name}
      </p>
    </footer>
  );
}

export function SitePage({
  children,
  mainClassName = "",
  testId,
}: {
  children: ReactNode;
  mainClassName?: string;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className="h-dvh overflow-x-hidden overflow-y-auto bg-background text-foreground"
    >
      <div className={CONTAINER}>
        <SiteHeader />
        <main className={mainClassName}>{children}</main>
        <SiteFooter />
      </div>
    </div>
  );
}
