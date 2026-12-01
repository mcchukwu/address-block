import type { MetaFunction } from "react-router";
import { Link } from "react-router";
import { brand } from "../brand";
import { PRIVACY_PATH, REPORT_ADDRESS_URL } from "../site-links";
import { TrustPage, TrustSection } from "../trust/trust-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: Terms` },
  {
    name: "description",
    content:
      "The terms for the hosted site, its map, saved places and shared links.",
  },
];

export default function TermsRoute() {
  return (
    <TrustPage
      title="Terms"
      intro="These terms cover the hosted site. The spec and the packages have their own MIT licence."
    >
      <TrustSection id="service" title="The service">
        <p>
          The site is free and needs no account. Use it for any lawful purpose.
          Do not use it to mislead, harass or endanger anyone, or to claim a
          place you do not control.
        </p>
      </TrustSection>

      <TrustSection id="addresses" title="Addresses">
        <p>
          Four words name a 3 metre cell. An address identifies an area on the
          map, not a person, a postal address or a legal land title. Do not rely
          on it for navigation where a mistake could cause harm.
        </p>
      </TrustSection>

      <TrustSection id="maps" title="Maps and search">
        <p>
          The map and place search use Google. Google&apos;s terms and privacy
          policy apply to those requests. The privacy page lists what leaves
          your device.
        </p>
      </TrustSection>

      <TrustSection id="spec" title="Open spec and packages">
        <p>
          The spec, the TypeScript, Go and Dart packages and the code in the
          public repository are released under the MIT licence. You may build on
          them under that licence.
        </p>
      </TrustSection>

      <TrustSection id="availability" title="Availability">
        <p>
          The hosted site is provided as is. The words and the code work
          offline. The map needs a connection and depends on Google. We may
          change, suspend or withdraw the hosted site at any time.
        </p>
      </TrustSection>

      <TrustSection id="liability" title="Liability">
        <p>
          To the extent the law allows, we are not liable for indirect or
          consequential loss from using the hosted site.
        </p>
      </TrustSection>

      <TrustSection id="changes" title="Changes">
        <p>
          We may update these terms. The current version is on this page, and
          continued use means you accept it.
        </p>
      </TrustSection>

      <TrustSection id="contact" title="Contact">
        <p>
          To report an address, use{" "}
          <a
            href={REPORT_ADDRESS_URL}
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
          >
            Report an address
          </a>
          . For privacy details, read the{" "}
          <Link
            to={PRIVACY_PATH}
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
          >
            privacy page
          </Link>
          .
        </p>
      </TrustSection>
    </TrustPage>
  );
}
