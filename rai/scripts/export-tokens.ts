/**
 * @file Export the original CSS and resolved token values for each theme and density to `dist/`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";

const css = ["palette", "tokens"]
  .map((name) => readFileSync(new URL(`../src/styles/${name}.css`, import.meta.url), "utf8"))
  .join("\n");
type Tokens = Record<string, string>;
const themes = ["light", "dark"] as const;
const base: Tokens = {};
const density: Record<string, Tokens> = {};
postcss.parse(css).walkRules((rule) => {
  const mode = rule.selector.match(/\[data-rai-density="([^"]+)"\]/)?.[1];
  const target = mode ? (density[mode] ??= {}) : base;
  rule.walkDecls(/^--rai-/, (decl) => {
    if (!mode && rule.selector !== ":root")
      throw new Error(`Unexpected token scope: ${rule.selector}`);
    target[decl.prop] = decl.value;
  });
});

/**
 * Resolve theme choices and variable references for a single density, preserving CSS expressions.
 * @throws If a reference is missing or cyclic, or a light-dark pair is malformed.
 */
function resolve(tokens: Tokens, theme: (typeof themes)[number]) {
  const result: Tokens = {};
  const visiting = new Set<string>();

  /** Cache resolved values and track the active reference chain to detect cycles. */
  function value(name: string): string {
    const cached = result[name];
    if (cached !== undefined && Object.hasOwn(result, name)) return cached;
    const token = tokens[name];
    if (token === undefined || visiting.has(name) || !Object.hasOwn(tokens, name))
      throw new Error(`Invalid token reference: ${name}`);
    visiting.add(name);
    const raw = token.replace(/light-dark\((.+)\)/g, (_, pair: string) => {
      const choices = postcss.list.comma(pair);
      const choice = choices[theme === "light" ? 0 : 1];
      if (choices.length !== 2 || choice === undefined)
        throw new Error(`Invalid colour pair: ${name}`);
      return choice;
    });
    result[name] = raw.replace(/var\((--rai-[\w-]+)\)/g, (_, reference: string) =>
      value(reference),
    );
    visiting.delete(name);
    return result[name];
  }
  for (const name of Object.keys(tokens)) value(name);
  return result;
}
const tokens = Object.fromEntries(
  themes.map((theme) => [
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
