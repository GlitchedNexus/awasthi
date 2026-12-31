/**
 * @file Check gzip budgets in KiB and report byte counts. Set `RAI_CSS_BASE` to compare against a previous build.
 */
import { appendFileSync, existsSync, readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, brotliCompressSync } from "node:zlib";
import postcss from "postcss";

const budgets = {
  styles: 16,
  "styles-no-fonts": 15.5,
  core: 4.5,
  forms: 2.875,
  layout: 4.125,
  overlays: 2.375,
  charts: 3.125,
  advanced: 3.25,
};
const typical = ["core", "forms", "layout"];

/** Measure raw, gzip and Brotli sizes in bytes for the same input. */
const size = (css: Buffer | string) => ({
  raw: Buffer.byteLength(css),
  gzip: gzipSync(css).length,
  brotli: brotliCompressSync(css).length,
});

/**
 * Measure a named bundle or compress the typical groups together in import order.
 * @returns Byte counts, or `null` when a required stylesheet is absent.
 */
function bundle(dir: string, name: string) {
  const files = (name === "Typical" ? typical : [name]).map((n) => join(dir, n + ".css"));
  if (!files.every((file) => existsSync(file))) return null;
  return size(Buffer.concat(files.map((file) => readFileSync(file))));
}
const lines = [
  "## Rai CSS (bytes)",
  "",
  "| Bundle | Raw | Gzip | Brotli | Gzip change | Gzip limit |",
  "| --- | ---: | ---: | ---: | ---: | ---: |",
];
const base = process.env.RAI_CSS_BASE;
if (base && !existsSync(join(base, "styles.css"))) throw Error("Missing base stylesheet");
for (const [name, limit] of Object.entries({ ...budgets, Typical: 9.75 })) {
  const current = bundle("dist", name);
  if (!current) throw Error("Run pnpm build:css before measuring " + name);
  const before = base && bundle(base, name);
  const delta = before ? current.gzip - before.gzip : null;
  const change = delta === null ? "—" : (delta > 0 ? "+" : "") + delta;
  const passed = current.gzip <= limit * 1024;
  lines.push(
    `| ${name} ${passed ? "" : "FAIL"} | ${current.raw} | ${current.gzip} | ${current.brotli} | ${change} | ${limit * 1024} |`,
  );
  if (!passed) process.exitCode = 1;
}
lines.push("", "Typical combines core, forms and layout before compression.");
const fonts = readdirSync("dist/files").filter((file) => file.endsWith(".woff2"));
const fontBytes = fonts.reduce((sum, file) => sum + statSync(join("dist/files", file)).size, 0);
lines.push(
  "",
  `Font assets total ${fontBytes} bytes across ${fonts.length} WOFF2 subsets. Browsers fetch subsets as needed.`,
);
const parts: Record<string, string> = JSON.parse(
  readFileSync("node_modules/.cache/rai/parts.json", "utf8"),
);
const repeats = new Map<string, Set<string>>();
for (const [part, css] of Object.entries(parts)) {
  postcss.parse(css).walkRules((rule) => {
    if (!rule.nodes.every((node) => node.type === "decl")) return;
    const signature = rule.nodes.map((node) => node.toString()).join(";");
    const names = repeats.get(signature) ?? new Set<string>();
    names.add(part);
    repeats.set(signature, names);
  });
}
lines.push(
  "",
  "### Repeated declaration blocks",
  "",
  "These are review candidates. Cascade order and media queries may require separate rules.",
  "",
);
const repeated = [...repeats]
  .filter(([, names]) => names.size > 1)
  .sort(([a, x], [b, y]) => b.length * (y.size - 1) - a.length * (x.size - 1));
for (const [decl, names] of repeated.slice(0, 5))
  lines.push(`- \`${decl}\` in ${[...names].join(", ")}`);
if (process.argv.includes("--details") || process.env.GITHUB_STEP_SUMMARY) {
  lines.push(
    "",
    "<details><summary>Stylesheet contributions</summary>",
    "",
    "Each source is compressed separately. Sizes are not additive.",
    "",
    "| Source | Raw | Gzip | Brotli |",
    "| --- | ---: | ---: | ---: |",
  );
  const sizes = Object.entries(parts).map(([name, css]) => ({ name, ...size(css) }));
  for (const row of sizes.sort((a, b) => b.gzip - a.gzip)) {
    lines.push(`| ${row.name} | ${row.raw} | ${row.gzip} | ${row.brotli} |`);
  }
  lines.push("", "</details>");
}
const report = lines.join("\n") + "\n";
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
