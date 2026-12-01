import { brand } from "./brand";

const FALLBACK = `https://${brand.domain}`;

/**
 * The origin used in absolute links. VITE_SITE_ORIGIN lets a preview or local
 * build point share and preview links at its own host while the canonical
 * domain is pending. Invalid values fall back to the brand domain.
 */
export function siteOrigin(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    return FALLBACK;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return FALLBACK;
    }
    if (url.pathname !== "/" || url.search !== "" || url.hash !== "") {
      return FALLBACK;
    }
    return url.origin;
  } catch {
    return FALLBACK;
  }
}
