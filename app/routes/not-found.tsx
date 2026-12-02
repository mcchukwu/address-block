import type { MetaFunction } from "react-router";
import { brand } from "../brand";
import { NotFoundPage } from "../not-found/not-found-page";

export const meta: MetaFunction = () => [
  { title: `${brand.name}: Page not found` },
  { name: "robots", content: "noindex" },
];

export default function NotFoundRoute() {
  return <NotFoundPage />;
}
