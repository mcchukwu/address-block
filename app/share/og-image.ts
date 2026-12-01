import { ImageResponse } from "@vercel/og";
import { createElement } from "react";
import { brand } from "../brand.js";
import { decodeCellCode, encodeCellCode } from "../map/cell-url.js";
import { addressImageCode } from "./og-image-path.js";

// @vercel/og is pinned to 1.0.1: later releases load a HarfBuzz wasm file
// that only a bundler supplies, so they fail under Node and Vitest.

// Satori does not load the app stylesheet, so the card repeats the dark
// background, foreground, accent and muted colours as rgb values.
const BACKGROUND = "rgb(11, 31, 20)";
const FOREGROUND = "rgb(244, 250, 246)";
const ACCENT = "rgb(126, 226, 184)";
const MUTED = "rgb(169, 196, 182)";

const ADDRESS_IMAGE_CACHE_CONTROL =
  "public, max-age=31536000, immutable";

function linesFor(words: string): [string, string] {
  const [first, second, third, fourth] = words.split(".");
  return [`${first}.${second}`, `${third}.${fourth}`];
}

function addressCard(words: string) {
  const [firstLine, secondLine] = linesFor(words);
  return createElement(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: BACKGROUND,
        color: FOREGROUND,
        padding: "64px 72px",
      },
    },
    createElement(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 28,
          letterSpacing: 6,
          color: ACCENT,
        },
      },
      createElement("span", null, brand.name.toUpperCase()),
      createElement("span", null, "3 m cell"),
    ),
    createElement(
      "div",
      {
        style: {
          display: "flex",
          flexDirection: "column",
          fontSize: 92,
          lineHeight: 1.08,
          letterSpacing: -2,
        },
      },
      createElement("span", null, firstLine),
      createElement("span", null, secondLine),
    ),
    createElement(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          fontSize: 30,
          color: MUTED,
        },
      },
      createElement("span", null, brand.tagline),
      createElement("span", null, brand.domain),
    ),
  );
}

export function addressImageResponse(request: Request): Response {
  const code = addressImageCode(new URL(request.url).pathname);
  const cell = code === null ? null : decodeCellCode(code);
  if (cell === null) {
    return new Response("Not found", { status: 404 });
  }
  return new ImageResponse(addressCard(encodeCellCode(cell)), {
    width: 1200,
    height: 630,
    headers: { "cache-control": ADDRESS_IMAGE_CACHE_CONTROL },
  });
}
