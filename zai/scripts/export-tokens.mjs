// Build CSS and JSON from the same declarations as the React package.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";

const css = ["palette", "tokens"]
  .map((name) => readFileSync(new URL(`../src/styles/${name}.css`, import.meta.url), "utf8"))
  .join("\n");
const base = {};
const density = {};
postcss.parse(css).walkRules((rule) => {
  const mode = rule.selector.match(/\[data-zai-density="([^"]+)"\]/)?.[1];
  const target = mode ? (density[mode] ??= {}) : base;
  rule.walkDecls(/^--zai-/, (decl) => {
    if (!mode && rule.selector !== ":root")
      throw new Error(`Unexpected token scope: ${rule.selector}`);
    target[decl.prop] = decl.value;
  });
});

// Resolve references and scheme-dependent colours. Preserve CSS lengths and expressions.
function resolve(tokens, theme) {
  const result = {};
  const visiting = new Set();
  function value(name) {
    if (Object.hasOwn(result, name)) return result[name];
    if (visiting.has(name) || !Object.hasOwn(tokens, name))
      throw new Error(`Invalid token reference: ${name}`);
    visiting.add(name);
    const raw = tokens[name].replace(/light-dark\((.+)\)/g, (_, pair) => {
      const choices = postcss.list.comma(pair);
      if (choices.length !== 2) throw new Error(`Invalid colour pair: ${name}`);
      return choices[theme === "light" ? 0 : 1];
    });
    result[name] = raw.replace(/var\((--zai-[\w-]+)\)/g, (_, reference) => value(reference));
    visiting.delete(name);
    return result[name];
  }
  for (const name of Object.keys(tokens)) value(name);
  return result;
}
const tokens = Object.fromEntries(
  ["light", "dark"].map((theme) => [
    theme,
    Object.fromEntries(
      Object.entries(density).map(([mode, overrides]) => [
        mode,
        resolve({ ...base, ...overrides }, theme),
      ]),
    ),
  ]),
);
const dist = new URL("../dist/", import.meta.url);
mkdirSync(dist, { recursive: true });
writeFileSync(new URL("tokens.css", dist), css);
writeFileSync(new URL("tokens.json", dist), JSON.stringify(tokens, null, 2) + "\n");
