import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "app", "tokens.css"), "utf8");

const MAP_TYPES = ["roadmap", "terrain", "satellite", "hybrid"] as const;
const ROLES = ["grid", "hover-fill", "hover-stroke", "selected"] as const;
const THEMES = [
  { name: "light", selector: ":root" },
  { name: "dark", selector: ".dark" },
] as const;

function declarations(selector: string): Map<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`).exec(css);
  if (!match) {
    throw new Error(`Missing ${selector} block in tokens.css`);
  }
  const values = new Map<string, string>();
  for (const declaration of match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    values.set(declaration[1], declaration[2].trim());
  }
  return values;
}

describe("map grid tokens", () => {
  it("defines every map type and theme palette as a colour token", () => {
    for (const theme of THEMES) {
      const tokens = declarations(theme.selector);
      for (const type of MAP_TYPES) {
        for (const role of ROLES) {
          const name = `map-${role}-${type}`;
          expect(tokens.get(name), `${theme.name} --${name}`).toMatch(
            /^rgba\(/,
          );
        }
      }
    }
  });
});
