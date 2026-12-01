import { brand } from "../brand.js";

// The home preview is written by the middleware for crawlers. Keeping the
// tags out of the document stops them appearing on address URLs.

export const HOME_TITLE = `${brand.name}: four words for every 3 metres`;
export const HOME_DESCRIPTION =
  "Get four short words for your exact spot. Send the link and it opens the exact place. Free, no account, works offline.";
export const HOME_IMAGE_WIDTH = 1200;
export const HOME_IMAGE_HEIGHT = 630;
const HOME_IMAGE_PATH = "/og-image.png";
const HOME_IMAGE_ALT = `${brand.name} card`;

export interface HomePreview {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  imageAlt: string;
}

export function homePreview(origin: string): HomePreview {
  return {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    canonicalUrl: new URL("/", origin).href,
    imageUrl: new URL(HOME_IMAGE_PATH, origin).href,
    imageAlt: HOME_IMAGE_ALT,
  };
}
