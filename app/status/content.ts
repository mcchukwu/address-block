export type ServiceState = "operational" | "maintenance" | "degraded" | "outage";

export interface Service {
  id: string;
  name: string;
  detail: string;
  state: ServiceState;
}

export interface Incident {
  date: string;
  title: string;
  state: "monitoring" | "resolved";
  summary: string;
}

export const STATUS_UPDATED = "2026-12-03";

export const MAP_PROVIDER = {
  name: "Google Maps",
  statusLabel: "Google Cloud status",
  statusUrl: "https://status.cloud.google.com/",
} as const;

export const VERCEL_STATUS = {
  name: "Vercel",
  statusLabel: "Vercel status",
  statusUrl: "https://www.vercel-status.com/",
} as const;

export const PROVIDERS = [VERCEL_STATUS, MAP_PROVIDER] as const;

export const SERVICES: readonly Service[] = [
  {
    id: "website",
    name: "Website and shared links",
    detail: "Pages, the map shell, saved places and settings.",
    state: "operational",
  },
  {
    id: "map",
    name: "Map and place search",
    detail: `${MAP_PROVIDER.name} tiles and place search. Needs a connection.`,
    state: "operational",
  },
  {
    id: "links",
    name: "Shared links and previews",
    detail: "Address links, QR codes and the preview card in chat apps.",
    state: "operational",
  },
];

export const INCIDENTS: readonly Incident[] = [];
