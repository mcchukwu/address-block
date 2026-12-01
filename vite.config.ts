import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { brand } from "./app/brand.ts";

// The shell HTML is written after the worker bundle, so it needs a revision
// from the build itself rather than from a file that does not exist yet.
const shellRevision =
  process.env.VERCEL_DEPLOYMENT_ID ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  String(Date.now());

export default defineConfig({
  plugins: [
    reactRouter(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      outDir: "build/client",
      manifest: {
        name: brand.name,
        short_name: brand.name,
        description: brand.tagline,
        start_url: "/map",
        scope: "/",
        display: "standalone",
        background_color: "rgb(11, 31, 20)",
        theme_color: "rgb(11, 31, 20)",
        icons: [
          {
            src: "/pwa-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webmanifest}"],
        additionalManifestEntries: [
          { url: "index.html", revision: shellRevision },
          { url: "__spa-fallback.html", revision: shellRevision },
        ],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./app", import.meta.url)),
    },
  },
});
