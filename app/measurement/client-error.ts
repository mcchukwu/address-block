import { logClientError } from "../error-reporter.js";

export const CLIENT_ERROR_MAX_BYTES = 2_048;
const CLIENT_ERROR_MESSAGE_MAX_LENGTH = 160;
const CLIENT_ERROR_WINDOW_MS = 60_000;
const CLIENT_ERROR_DEFAULT_LIMIT = 5;

const KINDS = new Set(["error", "rejection"]);

export interface ClientErrorOptions {
  log?: (line: string) => void;
  now?: () => number;
  limit?: number;
}

interface RateWindow {
  count: number;
  startedAt: number;
}

const windows = new Map<string, RateWindow>();

function callerFor(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) {
    return first;
  }
  return request.headers.get("x-real-ip")?.trim() ?? "unknown";
}

function allowed(
  caller: string,
  now: number,
  limit: number,
): boolean {
  const current = windows.get(caller);
  if (current === undefined || now - current.startedAt >= CLIENT_ERROR_WINDOW_MS) {
    windows.set(caller, { count: 1, startedAt: now });
    return true;
  }
  if (current.count >= limit) {
    return false;
  }
  current.count += 1;
  return true;
}

export function sanitizeClientMessage(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/https?:\/\/\S+/gi, "[redacted]")
    .replace(/\b[a-z]{3,7}(?:\.[a-z]{3,7}){3}\b/gi, "[redacted]")
    .replace(/\s+/g, " ")
    .replace(/-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+/g, "[redacted]")
    .trim()
    .slice(0, CLIENT_ERROR_MESSAGE_MAX_LENGTH)
    .trim();
}

function json(status: number, body: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function readBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > CLIENT_ERROR_MAX_BYTES) {
    return null;
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > CLIENT_ERROR_MAX_BYTES) {
    return null;
  }
  return text;
}

/**
 * Receives an error from the browser, drops everything that could identify a
 * place, and writes one short line to the host logs.
 */
export async function clientErrorResponse(
  request: Request,
  options: ClientErrorOptions = {},
): Promise<Response> {
  if (request.method !== "POST") {
    return json(405, { error: "Method not allowed." });
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return json(415, { error: "Expected JSON." });
  }

  const body = await readBody(request);
  if (body === null) {
    return json(413, { error: "Body too large." });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return json(400, { error: "Invalid JSON." });
  }
  if (typeof parsed !== "object" || parsed === null) {
    return json(400, { error: "Invalid body." });
  }
  const source = parsed as Record<string, unknown>;
  const message =
    typeof source.message === "string"
      ? sanitizeClientMessage(source.message)
      : "";
  if (message.length === 0) {
    return json(400, { error: "A message is required." });
  }
  const kind =
    typeof source.kind === "string" && KINDS.has(source.kind)
      ? source.kind
      : "error";

  const now = options.now?.() ?? Date.now();
  if (!allowed(callerFor(request), now, options.limit ?? CLIENT_ERROR_DEFAULT_LIMIT)) {
    return json(429, { error: "Too many errors." });
  }

  const log = options.log ?? logClientError;
  log(`client-error ${kind}: ${message}`);
  return new Response(null, { status: 204 });
}
