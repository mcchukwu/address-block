import { encodeCellAddress } from "#spec/address";
import { cellIdFor } from "#spec/grid";
import { brand } from "../brand";
import quickStart from "./quick-start.json" with { type: "json" };

export const SAMPLE_POINT = { lat: 9.05785, lng: 7.49508 } as const;
const sample = encodeCellAddress(cellIdFor(SAMPLE_POINT));
export const SAMPLE_BASE32 = sample.base32;
export const SAMPLE_OUTPUT = `${sample.words.join(" ")} ${sample.base32}`;
export const QUICK_START = quickStart.source.trim();

export interface InstallTarget {
  id: "npm" | "pub" | "go";
  label: string;
  command: string;
  url: string;
  detail: string;
}

export const INSTALL_TARGETS = [
  {
    id: "npm",
    label: "npm",
    command: "npm install address-block",
    url: "https://www.npmjs.com/package/address-block",
    detail: "Node 22 and newer.",
  },
  {
    id: "pub",
    label: "pub.dev",
    command: "dart pub add address_block",
    url: "https://pub.dev/packages/address_block",
    detail: "Dart 3.4 and newer.",
  },
  {
    id: "go",
    label: "Go",
    command: "go get github.com/mcchukwu/address-block/spec",
    url: "https://pkg.go.dev/github.com/mcchukwu/address-block/spec",
    detail: "Go 1.22 and newer.",
  },
] as const satisfies readonly InstallTarget[];

// Developers deploy their own copy, so the snippet never points at this site.
export const SELF_HOSTED_ORIGIN = "https://your-domain.example";

export const EMBED_SNIPPET = `<script
  src="${SELF_HOSTED_ORIGIN}/embed.js"
  data-target="#address"
  data-container="#picker"
></script>`;

export const SELF_HOSTING_STEPS = [
  {
    title: "Deploy this app",
    body: "Run the repository on your domain. The picker, the map and the spec are all in it.",
  },
  {
    title: "Use your Maps key",
    body: "Set VITE_MAPS_API_KEY and the light and dark map IDs. Map loads use your Google Cloud quota.",
  },
  {
    title: "Point the snippet at your domain",
    body: "Replace the example origin with your domain. The host page gets the iframe and the selected four words.",
  },
] as const;

export const EMBED_EVENT_SNIPPET = `const picker = document.querySelector("#picker");

picker.addEventListener("address-block:change", (event) => {
  document.querySelector("#selected").textContent =
    event.detail.address;
});`;

export const DEVELOPERS_EMAIL = `developers@${brand.domain}`;
export const DEVELOPERS_MAILTO_URL = `mailto:${DEVELOPERS_EMAIL}?subject=${encodeURIComponent("Tell us what you need")}`;
