import { next } from "@vercel/functions";
// Vercel loads the middleware as native ESM, so relative imports keep the .js suffix.
import { POSITION_PATH } from "./app/location/position-path.js";
import { positionResponse } from "./app/location/position-endpoint.js";
import { addressImageCode } from "./app/share/og-image-path.js";
import { addressImageResponse } from "./app/share/og-image.js";
import { previewOrApp } from "./app/share/link-preview.js";

export const config = {
  runtime: "nodejs",
  matcher:
    "/((?!assets/|og-image\\.png|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
};

export default function middleware(request: Request): Response {
  const pathname = new URL(request.url).pathname;
  if (pathname === POSITION_PATH) {
    return positionResponse(request);
  }
  if (addressImageCode(pathname) !== null) {
    return addressImageResponse(request);
  }
  return previewOrApp(request, next);
}
