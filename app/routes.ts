import { type RouteConfig, route } from "@react-router/dev/routes";

const design = import.meta.env.DEV
  ? [route("/design", "routes/design.tsx")]
  : [];

export default [
  ...design,
  route("/embed", "routes/embed.tsx"),
  route("/privacy", "routes/privacy.tsx"),
  route("/terms", "routes/terms.tsx"),
  route("/", "routes/landing.tsx"),
  route("/:code", "routes/map.tsx"),
] satisfies RouteConfig;
