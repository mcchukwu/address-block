import { next } from "@vercel/functions";
// Vercel loads the middleware as native ESM, so relative imports keep the .js suffix.
import { POSITION_PATH } from "./app/location/position-path.js";
import { positionResponse } from "./app/location/position-endpoint.js";
import { previewOrApp } from "./app/share/link-preview.js";

export const config = {
  runtime: "nodejs",
  matcher: "/((?!assets/|og-image\\.png|favicon\\.ico|robots\\.txt).*)",
};

export default function middleware(request: Request): Response {
  if (new URL(request.url).pathname === POSITION_PATH) {
    return positionResponse(request);
  }
  return previewOrApp(request, next);
}
