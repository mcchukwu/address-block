import { Link } from "react-router";
import { brand } from "../brand";
import {
  PRIVACY_PATH,
  REPORT_ADDRESS_URL,
  STATUS_URL,
  TERMS_PATH,
} from "../site-links";
import { REPOSITORY_URL, SPEC_URL } from "./content";

const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

export function LandingFooter() {
  return (
    <footer
      aria-label="Site"
      className="mt-auto flex flex-col gap-4 pt-12 pb-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="m-0" suppressHydrationWarning>
        © {new Date().getFullYear()} {brand.name}
      </p>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link to={PRIVACY_PATH} className={LINK}>
          Privacy
        </Link>
        <Link to={TERMS_PATH} className={LINK}>
          Terms
        </Link>
        <a
          href={STATUS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          Status
        </a>
        <a
          href={SPEC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          Spec
        </a>
        <a
          href={REPOSITORY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          Source
        </a>
        <a href={REPORT_ADDRESS_URL} className={LINK}>
          Report an address
        </a>
      </nav>
    </footer>
  );
}
