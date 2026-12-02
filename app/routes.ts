import { type RouteConfig, route } from "@react-router/dev/routes";

const design = import.meta.env.DEV
  ? [route("/design", "routes/design.tsx")]
  : [];

export default [
  ...design,
  route("/developers", "routes/developers.tsx"),
  route("/embed", "routes/embed.tsx"),
  route("/privacy", "routes/privacy.tsx"),
  route("/terms", "routes/terms.tsx"),
  route("/", "routes/landing.tsx"),
  route("/:code", "routes/map.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
