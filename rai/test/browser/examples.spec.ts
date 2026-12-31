import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { StoryIndex } from "storybook/internal/types";

test("the Code panel copies standalone TSX for every pattern and template", async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const { entries }: StoryIndex = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
  const examples = Object.values(entries).filter(
    (entry) => entry.type === "story" && /^(Patterns|Templates)\//.test(entry.title),
  );
  expect(examples.length).toBeGreaterThan(0);

  // Capture the actual copy action without touching the developer's clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });

  for (const { id } of examples) {
    await test.step(id, async () => {
      await page.goto("/?path=/story/" + id);
      await page.getByRole("tab", { name: "Code", exact: true }).click();
      const panel = page
        .getByRole("tabpanel")
        .filter({ hasText: "export default function Example" });
      await panel.getByRole("button", { name: "Copy", exact: true }).click({ timeout: 10_000 });
      const source = await page.locator("html").getAttribute("data-copied");
      expect(source).toContain('import "@glitchednexus/rai/styles.css"');
      expect(source).toContain('from "@glitchednexus/rai"');
      expect(source).not.toMatch(/from ["'](?:\.|@storybook|@glitchednexus\/rai\/)/);
      writeFileSync(info.outputPath(id + ".tsx"), source ?? "");
    });
  }

  // Resolve each file against the package exports, independently of the Storybook build.
  const config = info.outputPath("tsconfig.json");
  writeFileSync(config, JSON.stringify({ extends: resolve("tsconfig.json"), include: ["*.tsx"] }));
  execFileSync("pnpm", ["exec", "tsc", "-p", config], { stdio: "inherit" });
});
