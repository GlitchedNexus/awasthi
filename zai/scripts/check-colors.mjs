// Checks Zai's color tokens in light and dark mode. Exits with 1 if any check fails.
//
// - Text: 4.5:1 against every background it can sit on (WCAG 2 AA).
// - Borders, focus rings, brand accents, status marks: 3:1 against the surfaces (WCAG 1.4.11).
// - Chart series: the categorical checks for color-blind and full-color readers. Neighbors
//   must differ by OKLab ΔE×100 ≥ 8 under protanopia and deuteranopia (6 to 8 only warns),
//   and by ≥ 15 for full-color vision. The first three must pass against each other too, for
//   charts where any two series can touch. Each series sits in the mode's lightness band with
//   enough chroma; one below 3:1 against the surface warns, because charts then rely on
//   their labels and table view.
// - Scales: lightness moves in one direction from low to high, and from the midpoint outward.
import { readFileSync } from "node:fs";
import { contrast, cvdDeltaE, deltaE, mixOver, oklch } from "./color-math.mjs";
import { buildScales } from "./palette.mjs";

const scales = buildScales();
const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");

function resolve(reference) {
  const hex = reference.match(/^#[0-9a-f]{6}$/i)?.[0];
  if (hex) return hex.toLowerCase();
  if (/^#fff$/i.test(reference)) return "#ffffff";
  const scale = reference.match(/^var\(--zai-([a-z]+)-(\d+)\)$/);
  const value = scale && scales[scale[1]]?.[scale[2]];
  if (!value) throw new Error(`Cannot resolve ${reference}`);
  return value;
}

const tokens = { light: {}, dark: {} };
for (const [, name, value] of css.matchAll(/--zai-((?:color|chart)-[a-z0-9-]+):\s*([^;]+);/g)) {
  const pair = value.match(/^light-dark\(\s*([^,]+?)\s*,\s*([^)]+\)?)\s*\)$/);
  // Translucent colors such as the overlay are not checked.
  if (pair && !value.includes("rgb(")) {
    tokens.light[name] = resolve(pair[1]);
    tokens.dark[name] = resolve(pair[2]);
  } else if (/^#[0-9a-f]{3,6}$/i.test(value.trim())) {
    tokens.light[name] = tokens.dark[name] = resolve(value.trim());
  }
}

const results = [];
const record = (status, mode, check, detail) => results.push({ status, mode, check, detail });

function ratio(mode, foreground, background, minimum, check) {
  const fg = tokens[mode][foreground];
  const bg = background.startsWith("#") ? background : tokens[mode][background];
  if (!fg || !bg) throw new Error(`Missing token ${fg ? background : foreground}`);
  const value = contrast(fg, bg);
  record(
    value >= minimum ? "pass" : "fail",
    mode,
    check,
    `${foreground} on ${background}: ${value.toFixed(2)}:1 (needs ${minimum}:1)`,
  );
}

const BAND = { light: [0.43, 0.78], dark: [0.48, 0.7] };
const backgrounds = ["color-background", "color-surface", "color-surface-raised"];
const tones = ["info", "success", "warning", "danger"];

for (const mode of ["light", "dark"]) {
  const t = tokens[mode];
  for (const text of ["color-text", "color-text-muted", ...tones.map((tone) => `color-${tone}`)]) {
    for (const background of backgrounds) ratio(mode, text, background, 4.5, "Text contrast");
  }
  for (const tone of tones) {
    const tint = mixOver(t[`color-${tone}`], 0.09, t["color-surface"]);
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
  const series = Array.from({ length: 8 }, (_, index) => t[`chart-${index + 1}`]);
  const label = (index) => `chart-${index + 1}`;
  series.forEach((hex, index) => {
    const { l, c } = oklch(hex);
    const [low, high] = BAND[mode];
    record(
      l >= low && l <= high && c >= 0.1 ? "pass" : "fail",
      mode,
      "Series lightness and chroma",
      `${label(index)} L ${l.toFixed(3)} (band ${low}–${high}), C ${c.toFixed(3)} (≥ 0.1)`,
    );
    const against = contrast(hex, t["color-surface"]);
    record(
      against >= 3 ? "pass" : "warn",
      mode,
      "Series contrast",
      `${label(index)} ${against.toFixed(2)}:1 on the surface${against >= 3 ? "" : ": charts must show labels or a table view"}`,
    );
  });
  const pairs = [...series.slice(1).map((_, index) => [index, index + 1]), [0, 2]];
  for (const [a, b] of pairs) {
    const cvd = cvdDeltaE(series[a], series[b]);
    const normal = deltaE(series[a], series[b]);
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
  const lightness = (names) => names.map((name) => oklch(t[name]).l);
  const steps = lightness(Array.from({ length: 7 }, (_, index) => `chart-scale-${index + 1}`));
  const towardsInk = mode === "light" ? (a, b) => b < a - 0.03 : (a, b) => b > a + 0.03;
  record(
    steps.every((value, index) => index === 0 || towardsInk(steps[index - 1], value))
      ? "pass"
      : "fail",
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
      values.every((value, index) => index === 0 || towardsInk(values[index - 1], value))
        ? "pass"
        : "fail",
      mode,
      "Diverging scale order",
      `${arm}: L ${values.map((value) => value.toFixed(2)).join(" → ")}`,
    );
  }
  record(
    oklch(t["chart-midpoint"]).c < 0.02 ? "pass" : "fail",
    mode,
    "Diverging midpoint is neutral",
    `chroma ${oklch(t["chart-midpoint"]).c.toFixed(3)}`,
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
