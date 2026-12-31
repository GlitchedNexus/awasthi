/**
 * @file Compile styles once, then split the result into public bundles and cache per-source CSS for size reports.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";
import postcss from "postcss";

/** Parse a stylesheet relative to `src/styles/` so imports can be inspected before compilation. */
const read = (name: string) => postcss.parse(readFileSync("src/styles/" + name, "utf8"));
const entry = read("index.css");
const groups = new Map<string, string[]>();
const parts = new Map<string, string>();
// Compile once. Give each source its own temporary layer so the minifier can't
// merge rules across file boundaries. Public styles all stay in the same rai layer.
entry.walkAtRules("import", (rule) => {
  const match = rule.params.match(/^"\.\/(.+)\.css" layer\(rai\)$/);
  if (!match?.[1]) return;
  const group = match[1];
  const files: string[] = [];
  groups.set(group, files);
  for (const source of read(group + ".css").nodes) {
    if (source.type === "comment") continue;
    if (source.type !== "atrule" || source.name !== "import")
      throw Error("Only imports belong in " + group + ".css");
    const name = basename(source.params.slice(1, -1), ".css");
    if (parts.has(name)) throw Error("Duplicate style: " + name);
    parts.set(name, "");
    files.push(name);
    rule.before(source.clone({ params: source.params + " layer(part-" + name + ")" }));
  }
  rule.remove();
});
const compiled = execFileSync("tailwindcss", ["-i", "-", "--minify"], {
  cwd: "src/styles",
  input: entry.toString(),
  encoding: "utf8",
});
const globalRules = postcss.parse(compiled);
globalRules.walkAtRules("layer", (rule) => {
  if (!rule.params.startsWith("part-")) return;
  const key = rule.params.slice(5);
  const previous = parts.get(key);
  if (previous === undefined || !rule.nodes) throw Error("Unexpected CSS layer: " + rule.params);
  parts.set(key, previous + rule.nodes.map((node) => node.toString()).join(""));
  rule.remove();
});
const base = globalRules.toString();

/** Put compiled component rules back in the public Rai cascade layer. */
const wrap = (content: string) => "@layer rai{" + content + "}";
mkdirSync("dist", { recursive: true });
let all = "";
for (const [group, names] of groups) {
  const content = names
    .map((name) => {
      const css = parts.get(name);
      if (!css) throw Error("Missing CSS for " + name);
      return css;
    })
    .join("");
  all += content;
  writeFileSync("dist/" + group + ".css", (group === "core" ? base : "") + wrap(content));
}
// Preserve Fontsource's relative URLs and unicode ranges so browsers fetch only needed subsets.
mkdirSync("dist/files", { recursive: true });
let fonts = "";
read("fonts.css").walkAtRules("import", (rule) => {
  const source = new URL(import.meta.resolve(rule.params.slice(1, -1)));
  const family = source.pathname.split("/").at(-2);
  copyFileSync(new URL("LICENSE", source), `dist/files/${family}-LICENSE`);
  const css = readFileSync(source, "utf8");
  for (const [, file] of css.matchAll(/url\(\.\/files\/([\w-]+\.woff2)\)/g)) {
    copyFileSync(new URL("files/" + file, source), "dist/files/" + file);
  }
  fonts += css + "\n";
});
const styles = base + wrap(all);
writeFileSync("dist/fonts.css", fonts);
writeFileSync("dist/styles-no-fonts.css", styles);
writeFileSync("dist/styles.css", fonts + styles);
// Keep analysis data outside the published package.
mkdirSync("node_modules/.cache/rai", { recursive: true });
writeFileSync("node_modules/.cache/rai/parts.json", JSON.stringify(Object.fromEntries(parts)));
