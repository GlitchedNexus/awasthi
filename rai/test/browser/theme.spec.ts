import { expect, test } from "@playwright/test";

test("Storybook theme follows the system and toolbar across Docs and Canvas", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/?path=/docs/components-text--docs");
  const frame = page.frameLocator("#storybook-preview-iframe");
  async function check(dark: boolean, docs = true) {
    const surface = dark ? "rgb(28, 28, 26)" : "rgb(255, 255, 255)";
    await expect(page.locator(".sidebar-container")).toHaveCSS(
      "background-color",
      dark ? "rgb(16, 15, 13)" : "rgb(247, 247, 244)",
    );
    await expect(page.locator(".sb-bar").first()).toHaveCSS("background-color", surface);
    await expect(frame.locator("body")).toHaveCSS(
      "background-color",
      dark ? "rgb(16, 15, 13)" : "rgb(255, 255, 255)",
    );
    if (docs) {
      await expect(frame.locator(".sbdocs-wrapper")).toHaveCSS("background-color", surface);
      await expect(frame.locator(".sbdocs-preview").first()).toHaveCSS("background-color", surface);
    }
  }
  async function select(from: string, to: string) {
    await page.getByText(from, { exact: true }).click();
    await page.getByText(to, { exact: true }).click();
  }
  await check(true);
  await page.emulateMedia({ colorScheme: "light" });
  await check(false);
  await select("system", "dark");
  await check(true);
  await page.getByText("Presets", { exact: true }).click();
  await expect(frame.locator(".rai-text-specimens")).toBeVisible();
  await check(true, false);
  await select("dark", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await check(false, false);
  await page.getByText("Docs", { exact: true }).click();
  await check(false);
  await select("light", "system");
  await check(true);
});
