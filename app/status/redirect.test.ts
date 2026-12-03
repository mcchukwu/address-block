import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brand } from "../brand";
import { STATUS_PATH } from "../site-links";

interface VercelConfig {
  redirects?: Array<{
    source: string;
    has?: Array<{ type: string; value: string }>;
    destination: string;
    permanent?: boolean;
  }>;
}

describe("status redirect", () => {
  it("sends the status host to the status page", () => {
    const config = JSON.parse(
      readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
    ) as VercelConfig;

    expect(config.redirects).toContainEqual({
      source: "/(.*)",
      has: [{ type: "host", value: `status.${brand.domain}` }],
      destination: `https://${brand.domain}${STATUS_PATH}`,
      permanent: true,
    });
  });
});
