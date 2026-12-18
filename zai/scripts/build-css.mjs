import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";
import postcss from "postcss";

// Compile once. Give each source its own temporary layer so the minifier can't
// merge rules across file boundaries. Public styles all stay in the same zai layer.
const read = (name) => postcss.parse(readFileSync("src/styles/" + name, "utf8"));
const entry = read("index.css");
const groups = new Map();
const parts = new Map();
entry.walkAtRules("import", (rule) => {
  const match = rule.params.match(/^"\.\/(.+)\.css" layer\(zai\)$/);
  if (!match) return;
  const group = match[1];
  const files = [];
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
  if (!parts.has(key)) throw Error("Unexpected CSS layer: " + rule.params);
  parts.set(key, parts.get(key) + rule.nodes.map((node) => node.toString()).join(""));
  rule.remove();
});
const base = globalRules.toString();
const wrap = (content) => "@layer zai{" + content + "}";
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
writeFileSync("dist/styles.css", base + wrap(all));
// Keep analysis data outside the published package.
mkdirSync("node_modules/.cache/zai", { recursive: true });
writeFileSync("node_modules/.cache/zai/parts.json", JSON.stringify(Object.fromEntries(parts)));
