/**
 * @file Checks Rai's color tokens in light and dark mode. Exits with 1 if any check fails.
 *
 * - Text: 4.5:1 against every background it can sit on (WCAG 2 AA).
 * - Borders, focus rings, brand accents, status marks: 3:1 against the surfaces (WCAG 1.4.11).
 * - Chart series: the categorical checks for color-blind and full-color readers. Neighbors
 *   must differ by OKLab ΔE×100 ≥ 8 under protanopia and deuteranopia (6 to 8 only warns),
 *   and by ≥ 15 for full-color vision. The first three must pass against each other too, for
 *   charts where any two series can touch. Each series sits in the mode's lightness band with
 *   enough chroma. Each must clear 3:1 against its surface.
 * - Scales: lightness moves in one direction from low to high, and from the midpoint outward.
 */
import { readFileSync } from "node:fs";
import { contrast, cvdDeltaE, deltaE, mixOver, oklch } from "./color-math.ts";
import { buildScales } from "./palette.ts";

const scales = buildScales();
const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");

/** Resolve an opaque hex literal or a Rai palette reference. Reject unknown scale steps. */
function resolve(reference: string) {
  const hex = reference.match(/^#[0-9a-f]{6}$/i)?.[0];
  if (hex) return hex.toLowerCase();
  if (/^#fff$/i.test(reference)) return "#ffffff";
  const scale = reference.match(/^var\(--rai-([a-z]+)-(\d+)\)$/);
  const value = scale?.[1] && scale[2] && scales[scale[1]]?.[scale[2]];
  if (!value) throw new Error(`Cannot resolve ${reference}`);
  return value;
}

const modes = ["light", "dark"] as const;
type Mode = (typeof modes)[number];
const tokens: Record<Mode, Record<string, string>> = { light: {}, dark: {} };
for (const [, name, value] of css.matchAll(/--rai-((?:color|chart)-[a-z0-9-]+):\s*([^;]+);/g)) {
  if (!name || !value) throw new Error("Invalid color token declaration");
  const pair = value.match(/^light-dark\(\s*([^,]+?)\s*,\s*([^)]+\)?)\s*\)$/);
  // Translucent colors such as the overlay are not checked.
  if (pair?.[1] && pair[2] && !value.includes("rgb(")) {
    tokens.light[name] = resolve(pair[1]);
    tokens.dark[name] = resolve(pair[2]);
  } else if (/^#[0-9a-f]{3,6}$/i.test(value.trim())) {
    tokens.light[name] = tokens.dark[name] = resolve(value.trim());
  }
}

type Status = "pass" | "warn" | "fail";
const results: { status: Status; mode: Mode; check: string; detail: string }[] = [];

/** Collect one result for the final counts and per-mode failure report. */
const record = (status: Status, mode: Mode, check: string, detail: string) =>
  results.push({ status, mode, check, detail });

/** Read a required opaque token and identify the affected theme if it is missing. */
function token(mode: Mode, name: string) {
  const value = tokens[mode][name];
  if (!value) throw new Error("Missing token " + name + " in " + mode + " mode");
  return value;
}

/**
 * Record whether a foreground token meets the minimum contrast ratio.
 * @param background - Token name or a computed hex color, such as a composited tint.
 */
function ratio(mode: Mode, foreground: string, background: string, minimum: number, check: string) {
  const fg = token(mode, foreground);
  const bg = background.startsWith("#") ? background : token(mode, background);
  const value = contrast(fg, bg);
  record(
    value >= minimum ? "pass" : "fail",
    mode,
    check,
    `${foreground} on ${background}: ${value.toFixed(2)}:1 (needs ${minimum}:1)`,
  );
}

const BAND = { light: [0.43, 0.78], dark: [0.48, 0.7] } as const;
const backgrounds = ["color-background", "color-surface", "color-surface-raised"];
const tones = ["info", "success", "warning", "danger"];

for (const mode of modes) {
  /** Look up a required color in the theme currently being checked. */
  const color = (name: string) => token(mode, name);
  for (const text of ["color-text", "color-text-muted", ...tones.map((tone) => `color-${tone}`)]) {
    for (const background of backgrounds) ratio(mode, text, background, 4.5, "Text contrast");
  }
  for (const tone of tones) {
    const tint = mixOver(color(`color-${tone}`), 0.09, color("color-surface"));
    ratio(mode, `color-${tone}`, tint, 4.5, "Text on its tinted surface");
    ratio(mode, "color-text", tint, 4.5, "Text on its tinted surface");
  }
  for (const fill of ["color-action", "color-action-hover"]) {
    ratio(mode, "color-on-action", fill, 4.5, "Text on a filled button");
  }
  for (const fill of ["color-danger", "color-danger-hover"]) {
    ratio(mode, "color-on-danger", fill, 4.5, "Text on a filled button");
  }
  const graphics = [
    "color-border",
    "color-focus",
    "color-ultramarine",
    "color-berry",
    "color-jade",
    "chart-good",
    "chart-warning",
    "chart-critical",
  ];
  for (const graphic of graphics) {
    for (const background of ["color-background", "color-surface"]) {
      ratio(mode, graphic, background, 3, "Graphic contrast");
    }
  }

  for (const slot of ["1", "2", "3", "4", "5", "6", "7", "8", "other"]) {
    ratio(mode, `chart-on-${slot}`, `chart-${slot}`, 4.5, "Text inside a series fill");
  }

  // Chart series.
  const series = Array.from({ length: 8 }, (_, index) => color(`chart-${index + 1}`));

  /** Convert a zero-based series index to its one-based chart token name. */
  const label = (index: number) => `chart-${index + 1}`;
  series.forEach((hex, index) => {
    const { l, c } = oklch(hex);
    const [low, high] = BAND[mode];
    record(
      l >= low && l <= high && c >= 0.1 ? "pass" : "fail",
      mode,
      "Series lightness and chroma",
      `${label(index)} L ${l.toFixed(3)} (band ${low}–${high}), C ${c.toFixed(3)} (≥ 0.1)`,
    );
    const against = contrast(hex, color("color-surface"));
    record(
      against >= 3 ? "pass" : "fail",
      mode,
      "Series contrast",
      `${label(index)} ${against.toFixed(2)}:1 on the surface (needs 3:1)`,
    );
  });
  const pairs: [number, number][] = series.slice(1).map((_, index) => [index, index + 1]);
  pairs.push([0, 2]);
  for (const [a, b] of pairs) {
    const first = color(label(a)),
      second = color(label(b));
    const cvd = cvdDeltaE(first, second);
    const normal = deltaE(first, second);
    record(
      cvd >= 8 ? "pass" : cvd >= 6 ? "warn" : "fail",
      mode,
      "Series color-blind separation",
      `${label(a)} / ${label(b)}: ΔE ${cvd.toFixed(1)} (target 8, floor 6)`,
    );
    record(
      normal >= 15 ? "pass" : "fail",
      mode,
      "Series full-color separation",
      `${label(a)} / ${label(b)}: ΔE ${normal.toFixed(1)} (floor 15)`,
    );
  }

  // Scales read in order.

  /** Read OKLCH lightness in the order the scale appears in a chart. */
  const lightness = (names: string[]) => names.map((name) => oklch(color(name)).l);
  const steps = lightness(Array.from({ length: 7 }, (_, index) => `chart-scale-${index + 1}`));

  /**
   * Check that each step moves more than 0.03 toward dark ink in light mode or light ink in dark mode.
   */
  function towardsInk(values: number[]) {
    return values.every((current, index) => {
      const previous = values[index - 1];
      if (previous === undefined) return index === 0;
      return mode === "light" ? current < previous - 0.03 : current > previous + 0.03;
    });
  }
  record(
    towardsInk(steps) ? "pass" : "fail",
    mode,
    "Magnitude scale order",
    `L ${steps.map((value) => value.toFixed(2)).join(" → ")}`,
  );
  for (const arm of ["negative", "positive"]) {
    const values = lightness([
      "chart-midpoint",
      `chart-${arm}-1`,
      `chart-${arm}-2`,
      `chart-${arm}-3`,
    ]);
    record(
      towardsInk(values) ? "pass" : "fail",
      mode,
      "Diverging scale order",
      `${arm}: L ${values.map((value) => value.toFixed(2)).join(" → ")}`,
    );
  }
  record(
    oklch(color("chart-midpoint")).c < 0.02 ? "pass" : "fail",
    mode,
    "Diverging midpoint is neutral",
    `chroma ${oklch(color("chart-midpoint")).c.toFixed(3)}`,
  );
}

const failures = results.filter((result) => result.status === "fail");
const warnings = results.filter((result) => result.status === "warn");
for (const result of [...failures, ...warnings]) {
  console.log(`${result.status.toUpperCase()} [${result.mode}] ${result.check}: ${result.detail}`);
}
console.log(
  `${results.length} color checks: ${results.length - failures.length - warnings.length} passed, ${warnings.length} warnings, ${failures.length} failed.`,
);
if (failures.length) process.exit(1);
