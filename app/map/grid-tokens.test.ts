import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "app", "tokens.css"), "utf8");

const MAP_TYPES = ["roadmap", "terrain", "satellite", "hybrid"] as const;
const ROLES = ["grid", "hover-fill", "hover-stroke", "selected"] as const;
const PALETTES = [
  { name: "light tiles", selector: ":root" },
  { name: "dark tiles", selector: '.map-host[data-tile-theme="dark"]' },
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

function rgba(value: string): [number, number, number, number] {
  const match =
    /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\s*\)$/.exec(value);
  if (!match) {
    throw new Error(`Not an rgba colour: ${value}`);
  }
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
  ];
}

function onWhite(value: string): [number, number, number] {
  const [red, green, blue, alpha] = rgba(value);
  return [red, green, blue].map((channel) =>
    Math.round(channel * alpha + 255 * (1 - alpha)),
  ) as [number, number, number];
}

function luminance([red, green, blue]: [number, number, number]): number {
  const channels = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastWithWhite(value: string): number {
  const foreground = luminance(onWhite(value));
  return 1.05 / (foreground + 0.05);
}

describe("map grid tokens", () => {
  it("defines every map type and tile palette as a colour token", () => {
    for (const palette of PALETTES) {
      const tokens = declarations(palette.selector);
      for (const type of MAP_TYPES) {
        for (const role of ROLES) {
          const name = `map-${role}-${type}`;
          expect(tokens.get(name), `${palette.name} --${name}`).toMatch(
            /^rgba\(/,
          );
        }
      }
    }
  });

  it("keeps the map palette fixed when the site theme changes", () => {
    const darkSite = declarations(".dark");
    for (const type of MAP_TYPES) {
      for (const role of ROLES) {
        expect(darkSite.has(`map-${role}-${type}`)).toBe(false);
      }
    }
  });

  it("keeps light map grid lines visible against a light map", () => {
    const tokens = declarations(":root");
    for (const type of ["roadmap", "terrain"] as const) {
      const value = tokens.get(`map-grid-${type}`);
      if (!value) {
        throw new Error(`Missing --map-grid-${type}`);
      }
      expect(contrastWithWhite(value), `--map-grid-${type}`).toBeGreaterThanOrEqual(
        3,
      );
    }
  });
});
