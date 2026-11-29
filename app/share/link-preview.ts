import { brand } from "../brand.js";
import { decodeCellCode, encodeCellCode } from "../map/cell-url.js";

export const CRAWLER_UA_SOURCE =
  ".*(bot|crawler|spider|slurp|facebookexternalhit|Embedly|embedly|Iframely|iframely|WhatsApp|whatsapp|Telegram|Discord|Slack|LinkedIn|Twitter|Pinterest|Skype|Google-InspectionTool).*";

const CRAWLER_UA = new RegExp(CRAWLER_UA_SOURCE, "i");

export function isCrawler(userAgent: string): boolean {
  return CRAWLER_UA.test(userAgent);
}

interface LinkPreview {
  words: string;
  canonicalUrl: string;
  imageUrl: string;
}

function linkPreviewFor(
  code: string,
  origin: string,
): LinkPreview | null {
  if (code.length === 0 || code.includes("/")) {
    return null;
  }
  const cell = decodeCellCode(code);
  if (cell === null) {
    return null;
  }
  const words = encodeCellCode(cell);
  return {
    words,
    canonicalUrl: new URL(`/${words}`, origin).href,
    imageUrl: new URL("/og-image.png", origin).href,
  };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

function renderPreview(preview: LinkPreview): string {
  const title = `${preview.words} · ${brand.name}`;
  const description = `${preview.words}. ${brand.tagline}`;
  const imageAlt = `${brand.name} card`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="canonical" href="${escapeHtml(preview.canonicalUrl)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${escapeHtml(brand.name)}" />
<meta property="og:title" content="${escapeHtml(preview.words)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:url" content="${escapeHtml(preview.canonicalUrl)}" />
<meta property="og:image" content="${escapeHtml(preview.imageUrl)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(preview.imageUrl)}" />
<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />
</head>
<body>
<main>
<h1>${escapeHtml(preview.words)}</h1>
<p>${escapeHtml(brand.tagline)}</p>
<p><a href="${escapeHtml(preview.canonicalUrl)}">Open in ${escapeHtml(brand.name)}</a></p>
</main>
</body>
</html>
`;
}

export function previewOrApp(
  request: Request,
  appShell: () => Response,
): Response {
  const url = new URL(request.url);
  const userAgent = request.headers.get("user-agent") ?? "";
  const preview = linkPreviewFor(
    url.pathname.replace(/^\/+/, ""),
    url.origin,
  );
  if (preview === null || !isCrawler(userAgent)) {
    return appShell();
  }
  return new Response(renderPreview(preview), {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=86400",
      vary: "user-agent",
    },
  });
}
