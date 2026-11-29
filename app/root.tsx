import type { ReactNode } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import "./styles.css";
import { brand } from "./brand";
import { mapsApiKey } from "./config";
import { SettingsEffects } from "./settings/settings-effects";
import { themeInitScript } from "./theme";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script>{themeInitScript}</script>
        <title>{brand.name}</title>
        <meta name="description" content={brand.tagline} />
        <Meta />
        <Links />
        <script
          async
          src={`https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&v=weekly&loading=async`}
        />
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
      <Outlet />
    </>
  );
}
