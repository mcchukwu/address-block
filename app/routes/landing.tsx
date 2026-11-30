import type { MetaFunction } from "react-router";
import { brand } from "../brand";
import { LandingPage } from "../landing/landing-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: four words for every 3 metres` },
  {
    name: "description",
    content:
      "Get four short words for your exact spot. Send the link and it opens the exact place. Free, no account, works offline.",
  },
];

export default function LandingRoute() {
  return <LandingPage />;
}
