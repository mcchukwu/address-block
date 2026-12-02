import { encodeCellAddress, formatBase32 } from "#spec/address";
import type { CellId } from "#spec/grid";
import { brand } from "../brand";
import { siteOrigin } from "../site-origin";
import type { LatLng } from "./types";

export type ShareNetwork = "whatsapp" | "telegram" | "x" | "email" | "sms";

export interface ShareMessage {
  readonly url: string;
  readonly text: string;
}

function withTrailingSlash(origin: string): string {
  return origin.endsWith("/") ? origin : `${origin}/`;
}

export function cellAddressUrl(origin: string, words: string): string {
  return `${withTrailingSlash(origin)}${encodeURIComponent(words)}`;
}

export function canonicalAddressUrl(words: string): string {
  return cellAddressUrl(
    siteOrigin(brand.domain, import.meta.env.VITE_SITE_ORIGIN),
    words,
  );
}

const SHARE_SUFFIX =
  "is my exact spot, a 3 m square. Tap to open it on the map:";

export function shareText(words: string): string {
  return `${words} ${SHARE_SUFFIX}`;
}

export function buildShareMessage(words: string, url: string): ShareMessage {
  return { url, text: shareText(words) };
}

export function shareHref(network: ShareNetwork, message: ShareMessage): string {
  const text = encodeURIComponent(message.text);
  const url = encodeURIComponent(message.url);
  const messageText = `${text}%20${url}`;

  switch (network) {
    case "whatsapp":
      return `https://wa.me/?text=${messageText}`;
    case "telegram":
      return `https://t.me/share/url?url=${url}&text=${text}`;
    case "x":
      return `https://x.com/intent/tweet?url=${url}&text=${text}`;
    case "email":
      return `mailto:?subject=${text}&body=${messageText}`;
    case "sms":
      return `sms:?body=${messageText}`;
  }
}

export function coordinatesText(point: LatLng): string {
  return `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`;
}

export function shortCodeFor(cell: CellId): string {
  return formatBase32(encodeCellAddress(cell).base32);
}
