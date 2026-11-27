import { type RouteConfig, route } from "@react-router/dev/routes";

const design = import.meta.env.DEV
  ? [route("/design", "routes/design.tsx")]
  : [];

export default [
  ...design,
  route("/:code?", "routes/map.tsx"),
] satisfies RouteConfig;
