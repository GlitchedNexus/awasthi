import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Button, Checkbox, DialogRoot, Input, SelectRoot, TabsRoot } from "zai";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

await test("the public component entry keeps its client boundary and renders on the server", () => {
  const entry = readFileSync(new URL(import.meta.resolve("zai")), "utf8");
  assert.match(entry, /^\s*["']use client["'];/);

  const html = renderToString(
    createElement(
      "main",
      null,
      createElement(Button, null, "Save"),
      createElement(Input, { "aria-label": "Email", type: "email" }),
      createElement(Checkbox, { "aria-label": "Updates" }),
      createElement(DialogRoot, null),
      createElement(SelectRoot, null),
      createElement(TabsRoot, null),
    ),
  );
  assert.match(html, /class="zai-button"/);
  assert.match(html, /class="zai-input"/);
  assert.match(html, /class="zai-checkbox"/);
});

await test("the CSS export includes compiled component styles and central tokens", () => {
  const css = readFileSync(new URL(import.meta.resolve("zai/styles.css")), "utf8");
  assert.match(css, /\.zai-dialog\b/);
  assert.match(css, /--zai-color-action:/);
  assert.doesNotMatch(css, /@(?:apply|theme|reference)\b/);

  const theme = readFileSync(new URL(import.meta.resolve("zai/tailwind.css")), "utf8");
  assert.match(theme, /--color-zai-action:\s*var\(--zai-color-action\)/);
});
