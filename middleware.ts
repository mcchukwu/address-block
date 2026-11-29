import { next } from "@vercel/functions";
import { previewOrApp } from "./app/share/link-preview.js";

export const config = {
  runtime: "nodejs",
  matcher: "/((?!assets/|og-image\\.png|favicon\\.ico|robots\\.txt).*)",
};

export default function middleware(request: Request): Response {
  return previewOrApp(request, next);
}
