import { sanitizeClientMessage } from "./client-error";

const CLIENT_ERROR_PATH = "/api/client-error";
const CLIENT_REPORT_INTERVAL_MS = 5_000;

let lastReportAt = 0;

/**
 * Sends a short, sanitized line. The error endpoint rate limits as well, but
 * not repeating the same loop every second keeps the host logs readable.
 */
export function reportClientError(
  message: string,
  kind: "error" | "rejection" = "error",
): void {
  const sanitized = sanitizeClientMessage(message);
  if (sanitized.length === 0) {
    return;
  }
  if (typeof window === "undefined") {
    return;
  }
  const now = Date.now();
  if (now - lastReportAt < CLIENT_REPORT_INTERVAL_MS) {
    return;
  }
  lastReportAt = now;
  void fetch(CLIENT_ERROR_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, message: sanitized }),
    keepalive: true,
  }).catch(() => undefined);
}
