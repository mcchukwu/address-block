import { track as sendToVercel } from "@vercel/analytics";

export const MEASUREMENT_EVENTS = [
  "map_opened",
  "returned",
  "example_tried",
  "selected",
  "copied",
  "shared",
  "embed_used",
  "dev_interest",
  "map_loaded",
  "places_request",
] as const;

export type MeasurementEvent = (typeof MEASUREMENT_EVENTS)[number];

export const MEASUREMENT_SURFACES = [
  "landing",
  "map",
  "embed",
  "search",
  "locate",
  "first_run",
  "address",
  "link",
  "coordinates",
  "short_code",
  "native",
  "whatsapp",
  "telegram",
  "x",
  "email",
  "sms",
  "suggest",
  "resolve",
] as const;

export type MeasurementSurface = (typeof MEASUREMENT_SURFACES)[number];

export interface MeasurementProperties {
  campaign?: string;
  surface: MeasurementSurface;
}

export type MeasurementSink = (
  event: MeasurementEvent,
  properties: MeasurementProperties,
) => void;

export interface MeasurementStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface Measurement {
  campaign: () => string | null;
  track: (event: MeasurementEvent, surface: MeasurementSurface) => void;
}

const CAMPAIGN_KEY = "address-block:campaign";
const CAMPAIGN_SEEN_KEY = "address-block:campaign-seen";
const CAMPAIGN_MAX_LENGTH = 64;

const eventNames = new Set<string>(MEASUREMENT_EVENTS);
const surfaceNames = new Set<string>(MEASUREMENT_SURFACES);

function cleanCampaign(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  const tag = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, CAMPAIGN_MAX_LENGTH);
  return tag.length === 0 ? null : tag;
}

export function campaignFromSearch(search: string): string | null {
  return cleanCampaign(new URLSearchParams(search).get("utm_campaign"));
}

function readCampaign(
  storage: MeasurementStorage | null,
  search: () => string,
): string | null {
  if (storage === null) {
    return campaignFromSearch(search());
  }
  try {
    if (storage.getItem(CAMPAIGN_SEEN_KEY) === "1") {
      return cleanCampaign(storage.getItem(CAMPAIGN_KEY));
    }
    const campaign = campaignFromSearch(search());
    if (campaign === null) {
      storage.removeItem?.(CAMPAIGN_KEY);
    } else {
      storage.setItem(CAMPAIGN_KEY, campaign);
    }
    storage.setItem(CAMPAIGN_SEEN_KEY, "1");
    return campaign;
  } catch {
    return campaignFromSearch(search());
  }
}

export function createMeasurement({
  send,
  storage = null,
  search = () => "",
}: {
  send: MeasurementSink;
  storage?: MeasurementStorage | null;
  search?: () => string;
}): Measurement {
  const campaign = readCampaign(storage, search);

  return {
    campaign: () => campaign,
    track: (event, surface) => {
      if (!eventNames.has(event) || !surfaceNames.has(surface)) {
        return;
      }
      send(
        event,
        campaign === null ? { surface } : { campaign, surface },
      );
    },
  };
}

interface MeasurementBridge {
  sink: MeasurementSink | null;
}

declare global {
  interface Window {
    __measurement?: MeasurementBridge;
  }
}

let browserMeasurement: Measurement | null = null;

function sessionStorage(): MeasurementStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Events fired before the Analytics component mounts still have to arrive.
 * The queue is the same one the component and its script use.
 */
function initAnalyticsQueue(): void {
  if (window.va) {
    return;
  }
  window.va = (event, properties) => {
    if (!window.vaq) {
      window.vaq = [];
    }
    window.vaq.push([event, properties]);
  };
}

function measurement(): Measurement | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (browserMeasurement === null) {
    initAnalyticsQueue();
    const bridge = import.meta.env.DEV
      ? (window.__measurement ??= { sink: null })
      : null;
    browserMeasurement = createMeasurement({
      storage: sessionStorage(),
      search: () => window.location.search,
      send: (event, properties) => {
        bridge?.sink?.(event, properties);
        sendToVercel(event, properties as unknown as Record<string, string>);
      },
    });
  }
  return browserMeasurement;
}

/** Reads the UTM campaign once per tab, before any route change can drop it. */
export function captureCampaign(): void {
  measurement();
}

export function track(
  event: MeasurementEvent,
  surface: MeasurementSurface,
): void {
  measurement()?.track(event, surface);
}
