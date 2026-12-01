import { next } from "@vercel/functions";
// Vercel loads the middleware as native ESM, so relative imports keep the .js suffix.
import { clientErrorResponse } from "./app/measurement/client-error.js";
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

export default async function middleware(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname;
  if (pathname === "/api/client-error") {
    return clientErrorResponse(request);
  }
  if (pathname === POSITION_PATH) {
    return positionResponse(request);
  }
  if (addressImageCode(pathname) !== null) {
    return addressImageResponse(request);
  }
  return previewOrApp(request, next);
}
