/**
 * @file Verify that the built Storybook index includes component docs and keeps patterns and templates example-only.
 */
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

import type { StoryIndex } from "storybook/internal/types";
const { entries }: StoryIndex = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const catalog = Object.values(entries);
const docs = catalog.filter((entry) => entry.type === "docs");
assert.ok(
  docs.some((entry) => entry.importPath.startsWith("./src/components/")),
  "Missing component docs",
);

for (const entry of docs) {
  assert.doesNotMatch(
    entry.title,
    /^(Patterns|Templates)\//,
    `${entry.title} should only have live examples`,
  );
  if (entry.tags?.includes("autodocs")) {
    assert.doesNotMatch(
      entry.importPath,
      /^\.\/src\/(stories|patterns|templates)\//,
      `Unexpected autodocs for ${entry.title}`,
    );
  }
}
