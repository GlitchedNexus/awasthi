import { test, expect, type Page } from "@playwright/test";
import axe from "axe-core";
import { readFileSync } from "node:fs";

type Theme = "light" | "dark";
type Entry = { id: string; title: string; type: string };
const { entries } = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as {
  entries: Record<string, Entry>;
};
const examples = new Map<string, string>();
for (const { id, type, title } of Object.values(entries)) {
  if (type !== "story") continue;
  const key = title.startsWith("Templates/") || title.startsWith("Patterns/") ? id : title;
  if (!examples.has(key) || id.endsWith("--default")) examples.set(key, id);
}

async function open(page: Page, id: string, theme: Theme) {
  // The test runs axe explicitly. Avoid a concurrent scan by the Storybook addon.
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}&audit=playwright`);
  await expect(page.locator("html")).toHaveAttribute("data-zai-theme", theme);
  await expect(page.locator("#storybook-root > :first-child")).toBeAttached();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function audit(page: Page, selector = "#storybook-root") {
  await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async (root) => {
    const engine = (window as typeof window & { axe: typeof axe }).axe;
    const report = await engine.run(root);
    return report.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
      reason: nodes[0]?.failureSummary,
    }));
  }, selector);
  expect(issues).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme });
    for (const id of examples.values()) {
      test(`@a11y ${id}`, async ({ page }) => {
        await open(page, id, theme);
        await audit(page);
      });
    }
    for (const id of [
      "templates-studio--dashboard",
      "templates-studio--setup",
      "foundations-density--comparison",
      "patterns-settings--typography",
    ]) {
      for (const width of [390, 1280]) {
        test(`@visual ${id} ${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 840 });
          await open(page, id, theme);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          if (id === "templates-studio--dashboard") {
            const table = page.locator(".zai-table-scroll");
            expect(
              await table.evaluate((element) => element.scrollWidth <= element.clientWidth),
            ).toBe(true);
          }
          await expect(page).toHaveScreenshot(`${id}-${theme}-${width}.png`, { fullPage: true });
        });
      }
    }
  });
}

test("Set up a workspace and manage a project", async ({ page }) => {
  await open(page, "templates-studio--setup", "light");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Continue").click();
  await expect(page.getByLabel("Workspace name")).toBeFocused();
  await page.getByLabel("Workspace name").fill("North studio");
  await button("Continue").click();
  await expect(page.getByRole("heading", { name: "Choose a density" })).toBeFocused();
  await page.getByRole("radio", { name: "Compact" }).check();
  await button("Continue").click();
  await button("Back").click();
  await expect(page.getByRole("radio", { name: "Compact" })).toBeChecked();
  await button("Continue").click();
  await button("Open workspace").click();
  await expect(page.getByText("North studio")).toBeVisible();
  await button("New project").click();
  await expect(page.getByLabel("Project name")).toBeFocused();
  await audit(page, '[role="dialog"]');
  await page.keyboard.press("Escape");
  await expect(button("New project")).toBeFocused();
  await button("New project").click();
  await page.getByLabel("Project name").fill("Atlas");
  await button("Create project").click();
  await page.getByRole("searchbox").fill("Atlas");
  await expect(page.getByText("1 of 6 projects")).toBeVisible();
  await button("Finish Atlas").click();
  await button("Active").click();
  await expect(page.getByText(/No matches/)).toBeVisible();
  await button("Active").click();
  await button("Reopen Atlas").click();
  await button("Start over").click();
  await expect(page.getByLabel("Workspace name")).toHaveValue("");
});
