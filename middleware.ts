import { next } from "@vercel/functions";
// Vercel loads the middleware as native ESM, so relative imports keep the .js suffix.
import { previewOrApp } from "./app/share/link-preview.js";

export const config = {
  runtime: "nodejs",
  matcher: "/((?!assets/|og-image\\.png|favicon\\.ico|robots\\.txt).*)",
};

export default function middleware(request: Request): Response {
  return previewOrApp(request, next);
}
