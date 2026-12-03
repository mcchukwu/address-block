import type { MetaFunction } from "react-router";
import { brand } from "../brand";
import { StatusPage } from "../status/status-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: Status` },
  {
    name: "description",
    content:
      "What is working on the hosted site, what the map depends on, and where to check for incidents.",
  },
];

export default function StatusRoute() {
  return <StatusPage />;
}
