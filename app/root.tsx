import type { ReactNode } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import "./tokens.css";
import "./styles.css";
import "./panel.css";

const mapsKey = import.meta.env.VITE_MAPS_API_KEY ?? "";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Address Block</title>
        <Meta />
        <Links />
        <script
          async
          src={`https://maps.googleapis.com/maps/api/js?key=${mapsKey}&v=weekly&loading=async`}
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
  return <Outlet />;
}
