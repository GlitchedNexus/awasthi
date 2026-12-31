/**
 * @file Generate the four SVG assets from the lattice and gray scale. With `--check`, report stale files without writing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { strictEqual } from "node:assert";
import lattice from "../src/brand/lattice.json" with { type: "json" };
const { path } = lattice;
const palette = readFileSync("src/styles/palette.css", "utf8");

/**
 * Read a gray step from the generated palette. A missing step means the assets cannot be generated.
 */
function gray(step: number) {
  const match = palette.match(new RegExp("--rai-gray-" + step + ": (#[a-f0-9]+)"));
  if (!match?.[1]) throw new Error("Missing gray " + step);
  return match[1];
}
const ink = gray(950),
  paper = gray(50);
const mark = `<path d="${path}"/>`;

/**
 * Wrap a mark in the shared 64-unit view box and write or verify its SVG.
 * @param file - Asset name without the extension.
 * @param size - Intrinsic width and height in pixels.
 */
function asset(file: string, size: number, content: string, fill = ink) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="${fill}">
  ${content}
</svg>
`;
  const target = "src/brand/" + file + ".svg";
  if (process.argv.includes("--check"))
    strictEqual(readFileSync(target, "utf8"), svg, "Run pnpm brand to refresh " + file);
  else writeFileSync(target, svg);
}
asset("rai", 256, mark);
asset(
  "favicon",
  32,
  `<style>@media (prefers-color-scheme: dark) { path { fill: ${paper} } }</style>
  ${mark}`,
);
asset(
  "app-icon",
  512,
  `<rect width="64" height="64" fill="${ink}"/>
  <g transform="translate(12 12) scale(.625)">${mark}</g>`,
  paper,
);
asset("pattern", 64, `<g transform="translate(8 8) scale(.75)" opacity=".08">${mark}</g>`);
