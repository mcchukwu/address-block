import type { Config } from "@react-router/dev/config";

export default {
  ssr: false,
  prerender: ["/", "/status", "/privacy", "/terms", "/developers"],
} satisfies Config;
