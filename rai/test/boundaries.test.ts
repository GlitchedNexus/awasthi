import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { test } from "node:test";
import ts from "typescript";

// Oxlint checks cycles. Resolve local edges here so aliases, directory imports
// and re-exports follow the same rules as direct imports.
const root = process.cwd();
const config = ts.getParsedCommandLineOfConfigFile(
  "tsconfig.json",
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(error: ts.Diagnostic) {
      throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
    },
  },
);
assert.ok(config, "Cannot load Rai tsconfig.json");
const { options } = config;
const entry = "src/index.ts";
const localPath = (file: string) => relative(root, file).split(sep).join("/");
const sample = (file: string) =>
  /^(src\/(fixtures|patterns|templates|stories)\/)|\.(test|stories)\.|\/story-data\./.test(file);

function violation(from: string, to: string, typeOnly: boolean) {
  if (!to.startsWith("src/")) {
    return "ARC-009: Keep Rai source independent of applications and repository tooling.";
  }
  if (/\.(stories|test)\./.test(from) || from.startsWith("src/stories/")) return;
  if (from.startsWith("src/fixtures/") || /\/story-data\./.test(from)) {
    if (to.startsWith("src/fixtures/") || (typeOnly && !sample(to))) return;
    return "ARC-005: Share fixture data or import production types with import type.";
  }
  const pattern = from.startsWith("src/patterns/");
  if (pattern || from.startsWith("src/templates/")) {
    const family = from.split("/").slice(0, 3).join("/") + "/";
    const allowed =
      to === entry ||
      to.startsWith("src/fixtures/") ||
      to.startsWith(family) ||
      (!pattern && to.startsWith("src/patterns/"));
    if (allowed && !/\.(stories|test)\./.test(to)) return;
    return pattern
      ? "ARC-011: Use the public entry point, shared fixtures or files in this pattern."
      : "ARC-006: Use the public entry point, patterns, fixtures or this template family.";
  }
  if (sample(to)) return "ARC-001: Move sample data and examples out of production code.";
  if (to === entry) {
    const id = from.startsWith("src/internal/") ? "ARC-003" : "ARC-002";
    return id + ": Import the defining module directly instead of the public entry point.";
  }
}

function inspect(file: string, text: string) {
  const from = localPath(file);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const issues: string[] = [];

  function check(specifier: ts.Node | undefined, typeOnly = false) {
    if (!specifier || !ts.isStringLiteralLike(specifier)) return;
    const name = specifier.text;
    const report = (to: string, message: string) => {
      const { line } = source.getLineAndCharacterOfPosition(specifier.getStart(source));
      issues.push(`${from}:${line + 1} → ${to} (${message})`);
    };
    if (
      /^src\/(patterns|templates)\//.test(from) &&
      !/\.(stories|test)\./.test(from) &&
      /^(?:@storybook\/|storybook(?:\/|$))/.test(name)
    ) {
      const id = from.startsWith("src/patterns/") ? "ARC-011" : "ARC-006";
      return report(name, `${id}: Move Storybook imports to the story.`);
    }
    let to;
    if (name === "@glitchednexus/rai") {
      to = entry;
    } else {
      const { resolvedModule } = ts.resolveModuleName(name, file, options, ts.sys);
      if (resolvedModule?.isExternalLibraryImport) return;
      if (!resolvedModule && !name.startsWith(".") && !isAbsolute(name)) return;
      to = localPath(resolvedModule?.resolvedFileName ?? resolve(dirname(file), name));
    }
    const message = violation(from, to, typeOnly);
    if (message) report(to, message);
  }

  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      // With verbatimModuleSyntax, inline type specifiers can leave a runtime import {}.
      const typeOnly = ts.isImportDeclaration(node)
        ? node.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword
        : node.isTypeOnly;
      check(node.moduleSpecifier, typeOnly);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))
    ) {
      check(node.arguments[0]);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      check(node.argument.literal, true);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return issues;
}

await test("Rai source follows the import boundaries", () => {
  const files = config.fileNames.filter((file) => localPath(file).startsWith("src/"));
  assert.ok(files.includes(resolve(entry)), "tsconfig must include the public entry");
  const issues = files.flatMap((file) => inspect(file, readFileSync(file, "utf8")));
  assert.deepEqual(issues, []);
});

await test("forbidden imports identify the rule and the importing line", () => {
  for (const [file, code, id] of [
    ["index.ts", 'export * from "./fixtures/tree";', "ARC-001"],
    ["components/example/view.ts", 'import("../gantt-chart/story-data");', "ARC-001"],
    ["components/example/view.ts", 'import "../..";', "ARC-002"],
    ["internal/tree/example.ts", 'import type { TreeMove } from "../../index.js";', "ARC-003"],
    ["fixtures/example.ts", 'import { Icon } from "../index";', "ARC-005"],
    ["fixtures/example.ts", 'import { type TreeMove } from "../index";', "ARC-005"],
    ["components/example/view.ts", 'import "@glitchednexus/rai";', "ARC-002"],
    ["internal/example.ts", 'export type { Example } from "../templates/example";', "ARC-001"],
    ["components/example/view.ts", 'import "../button/button.test";', "ARC-001"],
    ["index.ts", 'export * from "./patterns/filtering/filtering";', "ARC-001"],
    ["templates/studio/example.ts", 'import "../../components/button/button";', "ARC-006"],
    ["templates/studio/example.ts", 'import "../membership/membership";', "ARC-006"],
    ["templates/studio/example.ts", 'import "./studio.stories";', "ARC-006"],
    ["patterns/filtering/example.ts", 'import "../../internal/utils/class-name";', "ARC-011"],
    [
      "patterns/filtering/example.ts",
      'import "../../templates/studio/workspace-setup";',
      "ARC-011",
    ],
    ["patterns/filtering/example.ts", 'import "../settings/settings";', "ARC-011"],
    [
      "patterns/filtering/example.ts",
      'import type { Meta } from "@storybook/react-vite";',
      "ARC-011",
    ],
    ["index.ts", 'import "../../other-app";', "ARC-009"],
  ] as const) {
    const issues = inspect(resolve("src", file), code);
    assert.equal(issues.length, 1, code);
    const [issue] = issues;
    assert.ok(issue && issue.includes(id) && issue.includes(file + ":1"), issue);
  }
});

await test("component composition, public fixture types and story imports stay valid", () => {
  for (const [file, code] of [
    ["components/example/view.ts", 'import "../button/button";'],
    ["fixtures/example.ts", 'import type { TreeMove } from "../index";'],
    ["templates/studio/example.ts", 'import { Button } from "../../index";'],
    ["templates/studio/example.ts", 'import "./project-dashboard";'],
    ["templates/studio/example.ts", 'import "../../patterns/filtering/filtering";'],
    ["patterns/analytics/example.ts", 'import "../../fixtures/charts";'],
    [
      "patterns/analytics/example.stories.tsx",
      'import type { Meta } from "@storybook/react-vite";',
    ],
    ["components/example/view.stories.tsx", 'import "../../fixtures/charts";'],
  ] as const)
    assert.deepEqual(inspect(resolve("src", file), code), []);
});
