import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "app", "tokens.css"), "utf8");

interface Oklch {
  lightness: number;
  chroma: number;
  hue: number;
}

type Theme = "light" | "dark";

const THEME_SELECTORS: Record<Theme, string> = {
  light: ":root",
  dark: ".dark",
};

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

const tokens: Record<Theme, Map<string, string>> = {
  light: declarations(THEME_SELECTORS.light),
  dark: declarations(THEME_SELECTORS.dark),
};

function raw(theme: Theme, name: string): string {
  const value = tokens[theme].get(name) ?? tokens.light.get(name);
  if (!value) {
    throw new Error(`Missing token --${name} in ${theme}`);
  }
  return value;
}

function resolve(theme: Theme, name: string): string {
  const seen = new Set<string>();
  let current = name;
  for (;;) {
    if (seen.has(current)) {
      throw new Error(`Circular token alias at --${current}`);
    }
    seen.add(current);
    const value = raw(theme, current);
    const alias = /^var\(--([\w-]+)\)$/.exec(value);
    if (!alias) {
      return value;
    }
    current = alias[1];
  }
}

function parseOklch(value: string): Oklch {
  const match =
    /^oklch\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*\)$/.exec(value);
  if (!match) {
    throw new Error(`Not an opaque oklch colour: ${value}`);
  }
  return {
    lightness: Number(match[1]),
    chroma: Number(match[2]),
    hue: Number(match[3]),
  };
}

function linearChannels(colour: Oklch): [number, number, number] {
  const radians = (colour.hue * Math.PI) / 180;
  const a = colour.chroma * Math.cos(radians);
  const b = colour.chroma * Math.sin(radians);
  const l = (colour.lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (colour.lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (colour.lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((channel) => Math.min(1, Math.max(0, channel))) as [
    number,
    number,
    number,
  ];
}

function relativeLuminance(value: string): number {
  const [red, green, blue] = linearChannels(parseOklch(value));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(theme: Theme, foreground: string, background: string): number {
  const first = relativeLuminance(resolve(theme, foreground));
  const second = relativeLuminance(resolve(theme, background));
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const COLOR_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "success",
  "success-foreground",
  "warning",
  "warning-foreground",
  "info",
  "info-foreground",
  "grid",
  "hover",
  "selected",
];

const TEXT_PAIRS: Array<[string, string]> = [
  ["foreground", "background"],
  ["foreground", "card"],
  ["foreground", "popover"],
  ["foreground", "secondary"],
  ["foreground", "muted"],
  ["foreground", "hover"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "hover"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["accent", "background"],
  ["accent", "card"],
  ["success", "background"],
  ["success", "card"],
  ["warning", "background"],
  ["warning", "card"],
  ["info", "background"],
  ["info", "card"],
  ["destructive", "background"],
  ["destructive", "card"],
];

const INTERFACE_PAIRS: Array<[string, string]> = [
  ["primary", "background"],
  ["primary", "card"],
  ["accent", "background"],
  ["accent", "card"],
  ["border", "background"],
  ["border", "card"],
  ["border", "popover"],
  ["input", "background"],
  ["input", "card"],
  ["ring", "background"],
  ["success", "background"],
  ["warning", "background"],
  ["info", "background"],
  ["destructive", "background"],
  ["grid", "background"],
  ["grid", "card"],
  ["selected", "background"],
  ["selected", "card"],
  ["selected", "hover"],
];

describe("design tokens", () => {
  it("defines every semantic colour token in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const name of COLOR_TOKENS) {
        expect(() => parseOklch(resolve(theme, name)), `${theme} --${name}`)
          .not.toThrow();
      }
    }
  });

  it("drives primary, ring and selected from the accent token", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const name of ["primary", "ring", "selected"]) {
        expect(tokens[theme].get(name), `${theme} --${name}`).toBe(
          "var(--accent)",
        );
      }
    }
  });

  it("keeps text pairs at a contrast of 4.5 or better in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const [foreground, background] of TEXT_PAIRS) {
        expect(
          contrast(theme, foreground, background),
          `${theme}: ${foreground} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps interface pairs at a contrast of 3 or better in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const [foreground, background] of INTERFACE_PAIRS) {
        expect(
          contrast(theme, foreground, background),
          `${theme}: ${foreground} on ${background}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("defines radius, three glow levels and motion tokens", () => {
    for (const name of ["radius", "radius-control", "radius-pill"]) {
      expect(
        Number.parseFloat(raw("light", name)),
        `--${name}`,
      ).toBeGreaterThan(0);
    }

    const glows = ["sm", "md", "lg"].map((size) =>
      raw("light", `glow-${size}`),
    );
    expect(new Set(glows).size).toBe(3);
    for (const glow of glows) {
      expect(glow).toContain("px");
    }

    for (const duration of ["fast", "base", "slow"]) {
      expect(
        Number.parseInt(raw("light", `motion-${duration}`), 10),
        `--motion-${duration}`,
      ).toBeGreaterThan(0);
    }
    for (const easing of ["standard", "enter", "exit"]) {
      expect(raw("light", `motion-ease-${easing}`)).toMatch(/^cubic-bezier\(/);
    }
  });

});
