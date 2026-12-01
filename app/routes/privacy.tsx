import type { MetaFunction } from "react-router";
import { brand } from "../brand";
import { REPORT_ADDRESS_URL } from "../site-links";
import { PRIVACY_DATA_FLOWS } from "../trust/privacy-data-flows";
import { TrustPage, TrustSection } from "../trust/trust-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: Privacy` },
  {
    name: "description",
    content:
      "What leaves your device when you use the map, search, saved places and shared links.",
  },
];

export default function PrivacyRoute() {
  return (
    <TrustPage
      title="Privacy"
      intro="The site is free. There are no accounts, no ads and no sale of data. This page lists every data flow so you can see what leaves your device and what stays on it."
    >
      <TrustSection id="data-flows" title="Data flows">
        <p>
          The list below covers the map, place search, the first view, analytics,
          errors, saved places, settings and shared links.
        </p>
        <ul
          data-testid="privacy-data-flows"
          className="grid gap-3 pl-0"
        >
          {PRIVACY_DATA_FLOWS.map((flow) => (
            <li
              key={flow}
              className="list-none rounded-lg border border-border bg-card p-4 text-card-foreground"
            >
              {flow}
            </li>
          ))}
        </ul>
      </TrustSection>

      <TrustSection id="your-choices" title="Your choices">
        <p>
          Saved places and settings can be removed by clearing site data in your
          browser. The words and the code keep working offline.
        </p>
        <p>
          To report an address that is wrong or offensive, use{" "}
          <a
            href={REPORT_ADDRESS_URL}
            className="min-h-11 underline underline-offset-4 hover:text-foreground"
          >
            Report an address
          </a>
          .
        </p>
      </TrustSection>

      <TrustSection id="changes" title="Changes">
        <p>
          If a data flow changes, this page changes before the new flow ships.
        </p>
      </TrustSection>
    </TrustPage>
  );
}
