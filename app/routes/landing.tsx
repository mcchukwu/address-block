import type { MetaFunction } from "react-router";
import { HOME_DESCRIPTION, HOME_TITLE } from "../share/site-meta";
import { LandingPage } from "../landing/landing-page";

export const meta: MetaFunction = () => [
  { title: HOME_TITLE },
  { name: "description", content: HOME_DESCRIPTION },
];

export default function LandingRoute() {
  return <LandingPage />;
}
