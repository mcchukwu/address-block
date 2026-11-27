import { type RouteConfig, route } from "@react-router/dev/routes";

export default [route("/:code?", "routes/map.tsx")] satisfies RouteConfig;
