import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(process.cwd(), "app", "tokens.css"), "utf8");

interface Oklch {
  lightness: number;
  chroma: number;
  hue: number;
}

function tokenValue(name: string): string {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  if (!match) {
    throw new Error(`Missing token --${name}`);
  }
  return match[1].trim();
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
  ];
}

function relativeLuminance(value: string): number {
  const [red, green, blue] = linearChannels(parseOklch(value)).map((channel) =>
    Math.min(1, Math.max(0, channel)),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string): number {
  const first = relativeLuminance(tokenValue(foreground));
  const second = relativeLuminance(tokenValue(background));
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT_PAIRS: Array<[string, string]> = [
  ["text", "surface"],
  ["text", "surface-raised"],
  ["text", "hover"],
  ["text-muted", "surface"],
  ["text-muted", "surface-raised"],
  ["text-muted", "hover"],
  ["text-on-accent", "accent"],
  ...["accent", "success", "warning", "danger", "info"].flatMap(
    (colour): Array<[string, string]> => [
      [colour, "surface"],
      [colour, "surface-raised"],
    ],
  ),
];

const INTERFACE_PAIRS: Array<[string, string]> = [
  ["accent", "surface"],
  ["accent", "surface-raised"],
  ["accent", "hover"],
  ["selected", "surface"],
  ["selected", "surface-raised"],
  ["selected", "hover"],
  ["grid", "surface"],
  ["grid", "surface-raised"],
  ["focus", "surface"],
  ["line", "surface"],
  ["line", "surface-raised"],
];

describe("design tokens", () => {
  it("defines every semantic colour token", () => {
    const names = [
      "surface",
      "surface-raised",
      "text",
      "text-muted",
      "text-on-accent",
      "accent",
      "success",
      "warning",
      "danger",
      "info",
      "grid",
      "hover",
      "selected",
    ];
    for (const name of names) {
      expect(() => parseOklch(tokenValue(name)), name).not.toThrow();
    }
  });

  it("keeps text pairs at a contrast of 4.5 or better", () => {
    for (const [foreground, background] of TEXT_PAIRS) {
      expect(
        contrast(foreground, background),
        `${foreground} on ${background}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps interface pairs at a contrast of 3 or better", () => {
    for (const [foreground, background] of INTERFACE_PAIRS) {
      expect(
        contrast(foreground, background),
        `${foreground} on ${background}`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("keeps spacing on the 4 px grid", () => {
    const steps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];
    for (const step of steps) {
      const value = tokenValue(`space-${step}`);
      const px = Number.parseFloat(value) * 16;
      expect(px, `--space-${step}`).toBeGreaterThan(0);
      expect(px % 4, `--space-${step}`).toBe(0);
    }
  });

  it("defines a type scale with 4 px line boxes", () => {
    for (const size of ["xs", "sm", "md", "lg", "xl", "2xl"]) {
      const fontSize = Number.parseFloat(tokenValue(`font-size-${size}`)) * 16;
      const lineHeight =
        Number.parseFloat(tokenValue(`line-height-${size}`)) * 16;
      expect(fontSize, `font-size-${size}`).toBeGreaterThan(0);
      expect(lineHeight, `line-height-${size}`).toBeGreaterThanOrEqual(fontSize);
      expect(lineHeight % 4, `line-height-${size}`).toBe(0);
    }
  });

  it("defines radii, three glow levels and motion", () => {
    for (const radius of ["sm", "md", "lg", "full"]) {
      expect(
        Number.parseFloat(tokenValue(`radius-${radius}`)),
        `radius-${radius}`,
      ).toBeGreaterThan(0);
    }

    const glows = ["sm", "md", "lg"].map((size) =>
      tokenValue(`glow-${size}`),
    );
    expect(new Set(glows).size).toBe(3);
    for (const glow of glows) {
      expect(glow).toContain("px");
    }

    for (const duration of ["fast", "base", "slow"]) {
      expect(
        Number.parseInt(tokenValue(`duration-${duration}`), 10),
        `duration-${duration}`,
      ).toBeGreaterThan(0);
    }
    for (const easing of ["standard", "out", "in"]) {
      expect(tokenValue(`ease-${easing}`), `ease-${easing}`).toMatch(
        /^cubic-bezier\(/,
      );
    }
  });
});
