import { brand } from "../app/brand.ts";

const DEFAULT_URL = `https://status.${brand.domain}`;
const USER_AGENT = `LinkCheck/1.0 (+https://${brand.domain})`;
const TIMEOUT_MS = 15_000;

function decode(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

function extractLinks(html, baseUrl) {
  const links = [];

  for (const match of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)) {
    const href = decode(match[1]).trim();
    if (href === "" || href.startsWith("#")) {
      continue;
    }
    if (href.startsWith("mailto:") || href.startsWith("tel:")) {
      links.push(href);
      continue;
    }
    try {
      links.push(new URL(href, baseUrl).href);
    } catch {
      continue;
    }
  }

  return [...new Set(links)];
}

async function check(url) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { url, status: response.status, ok: response.status < 400 };
  } catch (error) {
    return {
      url,
      status: null,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function validMailto(value) {
  return /^mailto:[^@\s]+@[^?\s]+/.test(value);
}

async function main() {
  const url = process.argv[2] ?? DEFAULT_URL;
  const response = await fetch(url, {
    redirect: "follow",
    headers: { "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    process.stderr.write(`links: ${url} returned ${response.status}\n`);
    process.exit(1);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    process.stderr.write(`links: ${url} is not HTML\n`);
    process.exit(1);
  }

  const links = extractLinks(await response.text(), response.url);
  if (links.length === 0) {
    process.stderr.write(`links: no links found on ${url}\n`);
    process.exit(1);
  }

  let failed = 0;
  for (const link of links) {
    if (link.startsWith("mailto:")) {
      if (validMailto(link)) {
        process.stdout.write(`ok mailto ${link}\n`);
      } else {
        process.stdout.write(`fail mailto ${link}\n`);
        failed += 1;
      }
      continue;
    }
    if (link.startsWith("tel:")) {
      continue;
    }
    if (link.includes("/cdn-cgi/l/email-protection")) {
      process.stdout.write(`skip cloudflare email ${link}\n`);
      continue;
    }

    const result = await check(link);
    if (result.ok) {
      process.stdout.write(`ok ${result.status} ${result.url}\n`);
    } else {
      const detail = result.error ? ` (${result.error})` : "";
      process.stdout.write(
        `fail ${result.status ?? "error"} ${result.url}${detail}\n`,
      );
      failed += 1;
    }
  }

  if (failed > 0) {
    process.stderr.write(`links: ${failed} failed\n`);
    process.exit(1);
  }

  process.stdout.write(`links: ${links.length} checked\n`);
}

await main();
