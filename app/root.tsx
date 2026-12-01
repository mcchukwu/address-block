import type { ReactNode } from "react";
import type { MetaFunction } from "react-router";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { Analytics } from "@vercel/analytics/react";
import "./styles.css";
import { brand } from "./brand";
import { ClientErrors } from "./measurement/client-errors";
import { captureCampaign } from "./measurement/measurement";
import { serviceWorkerInitScript } from "./service-worker";
import { SettingsEffects } from "./settings/settings-effects";
import { themeInitScript } from "./theme";

captureCampaign();

export const meta: MetaFunction = () => [
  { title: brand.name },
  { name: "description", content: brand.tagline },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="rgb(11, 31, 20)" />
        <script>{themeInitScript}</script>
        <script>{serviceWorkerInitScript}</script>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <SettingsEffects />
      <ClientErrors />
      <Outlet />
      <Analytics />
    </>
  );
}
