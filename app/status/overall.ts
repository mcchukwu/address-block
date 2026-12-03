import type { Service, ServiceState } from "./content";

const SEVERITY: Record<ServiceState, number> = {
  operational: 0,
  maintenance: 1,
  degraded: 2,
  outage: 3,
};

export function overallState(services: readonly Service[]): ServiceState {
  return services.reduce<ServiceState>(
    (worst, service) =>
      SEVERITY[service.state] > SEVERITY[worst] ? service.state : worst,
    "operational",
  );
}

export function formatStatusDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export const OVERALL_COPY: Record<
  ServiceState,
  { label: string; detail: string }
> = {
  operational: {
    label: "All hosted services are working",
    detail: "The site, map and shared links are up.",
  },
  maintenance: {
    label: "Scheduled maintenance",
    detail: "Some services may be unavailable during the window.",
  },
  degraded: {
    label: "Some services are degraded",
    detail: "Check the service list for what is affected.",
  },
  outage: {
    label: "A service is down",
    detail: "Check the service list and the provider status.",
  },
};
