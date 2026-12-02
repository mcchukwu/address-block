import { brand } from "../brand.js";
import { decodeCellCode, encodeCellCode } from "../map/cell-url.js";
import { siteOrigin } from "../site-origin.js";
import { addressImagePath } from "./og-image-path.js";
import {
  HOME_IMAGE_HEIGHT,
  HOME_IMAGE_WIDTH,
  homePreview,
} from "./site-meta.js";

export const CRAWLER_UA_SOURCE =
  ".*(bot|crawler|spider|slurp|facebookexternalhit|Embedly|embedly|Iframely|iframely|WhatsApp|whatsapp|Telegram|Discord|Slack|LinkedIn|Twitter|Pinterest|Skype|Google-InspectionTool).*";

const CRAWLER_UA = new RegExp(CRAWLER_UA_SOURCE, "i");

export function isCrawler(userAgent: string): boolean {
  return CRAWLER_UA.test(userAgent);
}

interface PagePreview {
  title: string;
  heading: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  imageAlt: string;
  body: string;
  actionLabel: string;
  actionUrl: string;
}

function addressPreviewFor(code: string, origin: string): PagePreview | null {
  if (code.length === 0 || code.includes("/")) {
    return null;
  }
  const cell = decodeCellCode(code);
  if (cell === null) {
    return null;
  }
  const words = encodeCellCode(cell);
  const canonicalUrl = new URL(`/${words}`, origin).href;
  return {
    title: `${words} · ${brand.name}`,
    heading: words,
    description: `${words}. ${brand.tagline}`,
    canonicalUrl,
    imageUrl: new URL(addressImagePath(words), origin).href,
    imageAlt: `${brand.name} card`,
    body: brand.tagline,
    actionLabel: `Open in ${brand.name}`,
    actionUrl: canonicalUrl,
  };
}

function homePagePreview(origin: string): PagePreview {
  const preview = homePreview(origin);
  return {
    ...preview,
    heading: preview.title,
    body: brand.tagline,
    actionLabel: "Open the map",
    actionUrl: new URL("/map", origin).href,
  };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

function renderPreview(preview: PagePreview): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(preview.title)}</title>
<meta name="description" content="${escapeHtml(preview.description)}" />
<link rel="canonical" href="${escapeHtml(preview.canonicalUrl)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${escapeHtml(brand.name)}" />
<meta property="og:title" content="${escapeHtml(preview.heading)}" />
<meta property="og:description" content="${escapeHtml(preview.description)}" />
<meta property="og:url" content="${escapeHtml(preview.canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(preview.imageUrl)}" />
<meta property="og:image:width" content="${HOME_IMAGE_WIDTH}" />
<meta property="og:image:height" content="${HOME_IMAGE_HEIGHT}" />
<meta property="og:image:alt" content="${escapeHtml(preview.imageAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(preview.title)}" />
<meta name="twitter:description" content="${escapeHtml(preview.description)}" />
<meta name="twitter:image" content="${escapeHtml(preview.imageUrl)}" />
<meta name="twitter:image:alt" content="${escapeHtml(preview.imageAlt)}" />
</head>
<body>
<main>
<h1>${escapeHtml(preview.heading)}</h1>
<p>${escapeHtml(preview.body)}</p>
<p><a href="${escapeHtml(preview.actionUrl)}">${escapeHtml(preview.actionLabel)}</a></p>
</main>
</body>
</html>
`;
}

function previewResponse(preview: PagePreview): Response {
  return new Response(renderPreview(preview), {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
      vary: "user-agent",
    },
  });
}

export function previewOrApp(
  request: Request,
  appShell: () => Response,
): Response {
  const url = new URL(request.url);
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!isCrawler(userAgent)) {
    return appShell();
  }
  const origin = siteOrigin(brand.domain, process.env.VITE_SITE_ORIGIN);
  if (url.pathname === "/") {
    return previewResponse(homePagePreview(origin));
  }
  const preview = addressPreviewFor(url.pathname.replace(/^\/+/, ""), origin);
  return preview === null ? appShell() : previewResponse(preview);
}
