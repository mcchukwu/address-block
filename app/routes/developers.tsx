import type { MetaFunction } from "react-router";
import { brand } from "../brand";
import { DevelopersPage } from "../developers/developers-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: Developers` },
  {
    name: "description",
    content:
      "Self-host the address picker or use the npm, pub.dev and Go packages. Read the open spec or tell us what you need to build.",
  },
];

export default function DevelopersRoute() {
  return <DevelopersPage />;
}
