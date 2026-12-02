/**
 * The origin used in absolute links. VITE_SITE_ORIGIN lets a preview or local
 * build point share and preview links at its own host while the canonical
 * domain is pending. Invalid values fall back to the brand domain.
 */
export function siteOrigin(domain: string, value: string | undefined): string {
  const fallback = `https://${domain}`;
  const trimmed = value?.trim();
  if (!trimmed) {
    return fallback;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return fallback;
    }
    if (url.pathname !== "/" || url.search !== "" || url.hash !== "") {
      return fallback;
    }
    return url.origin;
  } catch {
    return fallback;
  }
}
