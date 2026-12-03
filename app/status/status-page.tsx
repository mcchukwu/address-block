import { Link } from "react-router";
import { CONTACT_URL } from "../site-links";
import { TrustPage, TrustSection } from "../trust/trust-page";
import { INCIDENTS, MAP_PROVIDER, PROVIDERS } from "./content";
import { formatStatusDate } from "./overall";
import { AlwaysAvailableList, ServiceList } from "./service-list";
import { STATUS_LINK } from "./status-style";
import { StatusSummary } from "./status-summary";

export function StatusPage() {
  return (
    <TrustPage
      title="Status"
      intro="The hosted site and what to check when something does not load. The four words and short codes work offline."
    >
      <StatusSummary />

      <TrustSection id="status-services" title="Services">
        <ServiceList />
      </TrustSection>

      <TrustSection id="status-map-capacity" title="Map capacity">
        <p data-testid="status-map-capacity">
          The hosted map uses {MAP_PROVIDER.name} on its free tier. If usage
          outgrows the quota, the map may pause. The words, codes, spec and
          packages keep working and stay free. You can self-host the app with
          your own map key; the{" "}
          <Link to="/developers" className={STATUS_LINK}>
            developers page
          </Link>{" "}
          has the setup. There is no paid plan today.
        </p>
      </TrustSection>

      <TrustSection id="status-always-available" title="Always available">
        <AlwaysAvailableList />
      </TrustSection>

      <TrustSection id="status-incidents" title="Incidents">
        <div data-testid="status-incidents">
          {INCIDENTS.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="font-medium">No incidents reported.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                When something breaks, the latest update appears here.
              </p>
            </div>
          ) : (
            <ol className="grid gap-3 pl-0">
              {INCIDENTS.map((incident) => (
                <li
                  key={`${incident.date}-${incident.title}`}
                  className="list-none rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{incident.title}</p>
                    <p className="text-xs text-muted-foreground">
                      <time dateTime={incident.date}>
                        {formatStatusDate(incident.date)}
                      </time>
                      {" - "}
                      {incident.state === "resolved" ? "Resolved" : "Monitoring"}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {incident.summary}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </TrustSection>

      <TrustSection id="status-providers" title="Check the providers">
        <div data-testid="status-providers">
          <p>
            If the whole site does not load, check Vercel. If the map does not
            load, check Google Cloud.
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 pl-0">
            {PROVIDERS.map((provider) => (
              <li key={provider.statusUrl} className="list-none">
                <a
                  href={provider.statusUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={STATUS_LINK}
                >
                  {provider.statusLabel}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </TrustSection>

      <p className="text-sm text-muted-foreground">
        Something wrong that is not listed?{" "}
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={STATUS_LINK}
        >
          Report a problem
        </a>
        .
      </p>
    </TrustPage>
  );
}
