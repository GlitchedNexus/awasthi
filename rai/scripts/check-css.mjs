import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync, brotliCompressSync } from "node:zlib";
import postcss from "postcss";

const budgets = {
  styles: 13,
  core: 3.75,
  forms: 2.5,
  layout: 3.625,
  overlays: 2.125,
  charts: 2.75,
  advanced: 2.875,
};
const typical = ["core", "forms", "layout"];
const size = (css) => ({
  raw: Buffer.byteLength(css),
  gzip: gzipSync(css).length,
  brotli: brotliCompressSync(css).length,
});
function bundle(dir, name) {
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
for (const [name, limit] of Object.entries({ ...budgets, Typical: 9 })) {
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
const parts = JSON.parse(readFileSync("node_modules/.cache/rai/parts.json", "utf8"));
const repeats = new Map();
for (const [part, css] of Object.entries(parts)) {
  postcss.parse(css).walkRules((rule) => {
    if (!rule.nodes.every((node) => node.type === "decl")) return;
    const signature = rule.nodes.map((node) => node.toString()).join(";");
    const names = repeats.get(signature) ?? new Set();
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
