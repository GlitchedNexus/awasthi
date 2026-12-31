/** @file Build copyable TSX for Storybook’s pattern and template stories. */

/** Source files and starting screen for one runnable example. */
type Example = {
  /** Entry module text loaded through Vite’s `?raw` import. */
  source: string;
  /** JSX expression for the live story’s initial state, such as `<Membership start="team" />`. */
  render: string;
  /** Local module text keyed by exact import paths. Modules appear in insertion order before the entry. */
  dependencies?: Record<string, string>;
  /** Raw CSS files in cascade order, embedded together in a single style element. */
  styles?: string[];
};

/**
 * Return Storybook parameters that let readers copy a standalone TSX module from the Code panel.
 * The default export renders the selected starting screen with Rai’s stylesheet and any supplied CSS.
 *
 * Use named imports in the repository’s standard format. Only these imports are merged or
 * rewritten from `../../index` to the public Rai package. Supply all local dependencies explicitly.
 */
export function exampleSource({ source, render, dependencies = {}, styles = [] }: Example) {
  const imports = new Map<string, Set<string>>();
  // Merge named imports shared by the entry and its inlined dependencies.
  const files = [...Object.values(dependencies), source].map((file) =>
    file
      .replace(/^import \{([^}]+)\} from "([^"]+)";/gm, (_, names: string, path: string) => {
        if (Object.hasOwn(dependencies, path)) return "";
        const module = path === "../../index" ? "@glitchednexus/rai" : path;
        const symbols = imports.get(module) ?? new Set<string>();
        for (const name of names
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean)) {
          symbols.add(name);
        }
        imports.set(module, symbols);
        return "";
      })
      .trim(),
  );

  const packages = ["@glitchednexus/rai"];
  if (imports.has("lucide-react")) packages.push("lucide-react");
  const lines = [
    '"use client";',
    "",
    "// React 19 · npm install " + packages.join(" "),
    'import "@glitchednexus/rai/styles.css";',
  ];
  for (const [path, names] of imports) {
    const list = [...names];
    const specifiers =
      list.length > 4 ? "\n  " + list.join(",\n  ") + ",\n" : " " + list.join(", ") + " ";
    lines.push(`import {${specifiers}} from "${path}";`);
  }
  lines.push("", ...files.flatMap((file) => [file, ""]));
  if (styles.length) {
    const css = styles.map((style) => style.trim()).join("\n\n");
    lines.push("const styles = `", css.replace(/[`$\\]/g, "\\$&"), "`;", "");
  }
  lines.push("export default function Example() {");
  if (styles.length) {
    lines.push(
      "  return (",
      "    <>",
      "      <style>{styles}</style>",
      "      " + render,
      "    </>",
      "  );",
    );
  } else {
    lines.push("  return " + render + ";");
  }
  lines.push("}");
  return { docs: { codePanel: true, source: { language: "tsx", code: lines.join("\n") } } };
}
