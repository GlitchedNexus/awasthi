import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";

const css = (name: string) => readFileSync("dist/" + name + ".css", "utf8");
const form = `<section class="zai-card" data-variant="raised">
  <div class="zai-stack" style="flex-direction:column;gap:12px">
    <label class="zai-field-label" for="name">Workspace</label>
    <input id="name" class="zai-input" value="Atlas" aria-invalid="true">
    <button class="zai-button" data-variant="primary">Create</button>
    <button class="zai-button" data-variant="secondary" data-disabled disabled>Cancel</button>
  </div>
</section>`;
for (const theme of ["light", "dark"]) {
  test(`@cross-browser modular styles match the full stylesheet in ${theme} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 420 });
    await page.setContent(
      `<!doctype html><html data-zai-theme="${theme}" data-zai-density="compact"><body>${form}</body></html>`,
    );
    const button = page.getByRole("button", { name: "Create" });
    const full = await page.addStyleTag({ content: css("styles") });
    await button.focus();
    await page.keyboard.press("ArrowRight");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    const before = await page.screenshot({ animations: "disabled" });
    await full.evaluate((node) => node.parentNode?.removeChild(node));
    for (const name of ["core", "forms", "layout"])
      await page.addStyleTag({ content: css(name) });
    await expect(button).toHaveCSS("min-height", "32px");
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(page.locator(".zai-card")).not.toHaveCSS("box-shadow", "none");
    const after = await page.screenshot({ animations: "disabled" });
    expect(after.equals(before)).toBe(true);
  });
}
