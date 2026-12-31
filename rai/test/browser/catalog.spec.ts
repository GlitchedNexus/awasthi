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
  await expect(page.locator("html")).toHaveAttribute("data-rai-theme", theme);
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
      "patterns-workspace-details--overview",
      "patterns-analytics--overview",
    ]) {
      for (const width of [390, 1280]) {
        test(`@visual ${id} ${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 840 });
          await open(page, id, theme);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          if (id === "templates-studio--dashboard") {
            const table = page.locator(".rai-table-scroll");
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

test("@cross-browser Set up a workspace and manage a project", async ({ page }) => {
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

test("@cross-browser Navigate the calendar and dismiss overlays by keyboard", async ({ page }) => {
  await open(page, "components-date-range-picker--default", "light");
  const trigger = page.getByRole("button", { name: /Reporting period/ });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const start = page.getByRole("button", { name: /October 1,/ });
  await start.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(trigger).toContainText("2026");
  await trigger.press("Enter");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await open(page, "components-context-menu--default", "dark");
  const target = page.locator(".rai-context-trigger");
  await target.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Pin" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(target).toBeFocused();
  await target.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Pin" }).click();
  await expect(target).toContainText("Pinned");
});

test("@cross-browser Sign in, edit preferences and manage members", async ({ page }) => {
  await open(page, "templates-membership--sign-in", "light");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Show password").click();
  await button("Hide password").click();
  await button("Continue").click();
  await page.locator(".rai-pin-slot").first().focus();
  await page.keyboard.type("123456");
  await button("Verify").click();
  const display = page.getByLabel("Display name");
  await display.fill("Morgan");
  const topics = page.getByRole("combobox", { name: /Notification topics/ });
  await topics.press("Enter");
  await page.getByRole("option", { name: "Comments" }).click();
  await page.keyboard.press("Escape");
  await button("Save changes").click();
  await expect(page.getByRole("status")).toContainText("Saved");
  await button("Open navigation").click();
  await button("Team").click();
  await button("Close navigation").click();
  await page.getByLabel("Member name").fill("Alex");
  await button("Add member").click();
  await page.getByRole("combobox", { name: /Role for Alex/ }).click();
  await page.getByRole("option", { name: "Editor" }).click();
  await expect(page.getByRole("status")).toContainText("Role updated");
  await button("Remove Alex").click();
  await expect(page.getByRole("status")).toContainText("Alex removed");
  await button("Open navigation").click();
  await button("Account").click();
  await button("Close navigation").click();
  await expect(display).toHaveValue("Morgan");
  await expect(topics).toContainText("Comments");
});

test("@cross-browser Explore workspace details by keyboard", async ({ page }) => {
  await open(page, "patterns-workspace-details--overview", "light");
  await page.getByRole("button", { name: "Dismiss announcement" }).click();
  await expect(page.getByText(/Invitations expire/)).toHaveCount(0);
  const config = page.getByRole("button", { name: "Configuration" });
  await config.press("Enter");
  await expect(config).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Tab");
  const keys = page.getByRole("button", { name: "Keyboard shortcuts" });
  await expect(keys).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(keys).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Ctrl", { exact: true })).toBeVisible();
});
test("@cross-browser Filter builds and hide a column", async ({ page }) => {
  await open(page, "components-data-table--filter-and-columns", "dark");
  await page.getByRole("checkbox", { name: "Failed only" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByText("Signal")).toBeVisible();
  await page.getByRole("checkbox", { name: "Show duration" }).click();
  await expect(page.getByRole("columnheader", { name: "Duration" })).toHaveCount(0);
});
test("@cross-browser Dismiss an Arabic date range calendar", async ({ page }) => {
  await open(page, "components-date-range-picker--right-to-left", "light");
  const trigger = page.getByRole("button", { name: /الفترة/ });
  await trigger.click();
  await expect(page.locator(".rai-range-popup")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("button", { name: "تطبيق" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("@cross-browser Mobile navigation groups and focus restoration", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "components-navigation-shell--grouped", "light");
  const toggle = page.getByRole("button", { name: "Open navigation" });
  await toggle.click();
  const group = page.getByRole("button", { name: "Administration" });
  await group.click();
  await expect(page.getByRole("button", { name: "Settings" })).toHaveCount(0);
  await group.press("Enter");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("button", { name: "Settings" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(toggle).toBeVisible();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await toggle.press("Enter");
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
});
test("@cross-browser Resize and page through builds", async ({ page }) => {
  await open(page, "components-data-table--paged", "dark");
  const handle = page.getByRole("separator", { name: "Project" });
  await handle.press("ArrowRight");
  await expect(handle).toHaveAttribute("aria-valuenow", "160");
  const box = await handle.boundingBox();
  if (!box) throw new Error("Missing column handle");
  await page.mouse.move(box.x + 10, box.y + 8);
  await page.mouse.down();
  await page.mouse.move(box.x + 42, box.y + 8, { steps: 3 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute("aria-valuenow", "192");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("cell", { name: "Fieldwork" })).toBeVisible();
  await expect(handle).toHaveAttribute("aria-valuenow", "192");
});

test("@cross-browser Switch apps and clear a filtered project list", async ({ page }) => {
  await open(page, "components-app-switcher--default", "light");
  const trigger = page.getByRole("button", { name: "Switch app, Studio" });
  await trigger.press("ArrowDown");
  await page.getByRole("menuitem", { name: "Library" }).click();
  await expect(page.getByRole("button", { name: "Switch app, Library" })).toBeFocused();
  await open(page, "components-filter-bar--default", "dark");
  const search = page.getByRole("searchbox", { name: "Search projects" });
  const status = page.getByRole("combobox", { name: "Status" });
  await expect(page.getByRole("button", { name: "Reset filters" })).toHaveCount(0);
  await status.click();
  await page.getByRole("option", { name: "Archived" }).click();
  await expect(page.getByRole("status")).toHaveText("Archive");
  await search.fill("archive");
  await status.click();
  await page.getByRole("option", { name: "Active", exact: true }).click();
  await expect(page.getByText("No matching projects")).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(page.getByText("Atlas, Signal, Archive")).toBeVisible();
});

test("@cross-browser Inspect a distribution and switch between figures and tables", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "patterns-analytics--overview", "light");
  const charts = page.getByRole("figure");
  await expect(charts).toHaveCount(4);
  for (const chart of await charts.all()) {
    const plot = chart.getByRole("group");
    // Prevent pointer events from clearing the keyboard selection during scrolling.
    await page.mouse.move(0, 0);
    await plot.scrollIntoViewIfNeeded();
    await plot.press("Home");
    const tooltip = chart.locator(".rai-chart-tooltip");
    await expect(tooltip).toBeVisible();
    const announcement = chart.locator('[aria-live="polite"]');
    await expect(announcement).toHaveText(/.+/);
    const first = await announcement.textContent();
    await plot.press("End");
    await expect(announcement).not.toHaveText(first!);
    const last = await announcement.textContent();
    expect(last).toMatch(/\S/);
    await plot.press("Escape");
    await expect(tooltip).toHaveCount(0);
    await expect(announcement).toBeEmpty();
    const toggle = chart.getByRole("button", { name: "Table view" });
    await toggle.click();
    const table = chart.getByRole("table");
    await expect(table).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const values = await table.getByRole("row").last().getByRole("cell").allTextContents();
    expect(values.length).toBeGreaterThan(1);
    for (const value of values) expect(last).toContain(value);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(plot).toBeVisible();
  }
  const ring = page.getByRole("group", { name: "Requests by region" });
  await ring.scrollIntoViewIfNeeded();
  const box = await ring.boundingBox();
  if (!box) throw new Error("Missing ring");
  await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2 - 70);
  await expect(ring.locator(".rai-chart-tooltip")).toContainText("Europe West");
});

test("@cross-browser Desktop navigation overlays the page without resizing it", async ({
  page,
}) => {
  await open(page, "components-navigation-shell--grouped", "dark");
  const main = page.locator(".rai-layout-page");
  const before = await main.boundingBox();
  const toggle = page.getByRole("button", { name: "Open navigation" });
  await toggle.click();
  await expect(page.getByRole("navigation")).toBeVisible();
  expect(await main.boundingBox()).toEqual(before);
  await expect(main).toHaveAttribute("inert", "");
  await page.mouse.click(850, 220);
  await expect(toggle).toBeFocused();
  await expect(main).not.toHaveAttribute("inert", "");
  await toggle.click();
  await page.getByRole("button", { name: "Settings" }).press("Enter");
  await expect(page.getByRole("button", { name: "Settings" })).toBeFocused();
  await expect(main).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  expect(await main.boundingBox()).toEqual(before);
});

test("Text presets and overrides use Rai typography", async ({ page }) => {
  await open(page, "components-text--presets", "light");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("text-transform", "uppercase");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCSS("font-size", "18px");
  await expect(page.getByText("PRJ-042")).toHaveCSS("font-family", /Geist Mono/);
  await audit(page);
  await open(page, "components-text--overrides", "dark");
  await expect(page.getByRole("heading")).toHaveCSS("font-size", "16px");
  await expect(page.getByText("Checks passed")).toHaveCSS("font-weight", "500");
  await expect(page.getByText("build-1024")).toHaveCSS("font-family", /Geist Mono/);
  await audit(page);
});

test("@cross-browser FilterBar clears a registry and restores focus when reset disappears", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "components-filter-bar--application-registry", "light");
  const region = page.getByRole("search", { name: "Search applications" });
  const search = region.getByRole("searchbox", { name: "Search applications" });
  const status = region.getByRole("combobox", { name: "Status" });
  const reset = region.getByRole("button", { name: "Clear filters" });
  await expect(reset).toHaveCount(0);
  await status.click();
  await page.getByRole("option", { name: "Draft" }).click();
  await expect(page.getByRole("status")).toHaveText("Signal");
  await search.fill("Atlas");
  await expect(page.getByRole("status")).toHaveText("No matching applications");
  await expect(reset).toBeInViewport();
  expect(await region.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    await region.evaluate((el) => el.clientWidth),
  );
  await audit(page);
  await reset.press("Enter");
  await expect(reset).toHaveCount(0);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(status).toHaveText("All statuses");
  await expect(page.getByRole("status")).toHaveText("Atlas, Signal, Beacon");
});

test("@cross-browser Workspace details fit a narrow screen with decorative branding", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const theme of ["light", "dark"] as const) {
    await open(page, "components-description-list--workspace", theme);
    await expect(page.getByRole("heading", { name: "Rai studio" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Alex Morgan, Taylor Wong" })).toHaveText("+2");
    await expect(page.getByRole("img")).toHaveCount(4);
    await expect(page.locator("kbd")).toHaveText(["Ctrl", "K"]);
    expect(await page.locator("html").evaluate((root) => root.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await audit(page);
  }
});

test("@cross-browser Avatar images, fallback initials and large counts", async ({ page }) => {
  await open(page, "components-avatar--image", "light");
  const image = page.getByRole("img", { name: "Rai studio" }).locator("img");
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((el) => (el instanceof HTMLImageElement ? el.naturalWidth : 0)))
    .toBeGreaterThan(0);
  await open(page, "components-avatar--unavailable-image", "dark");
  await expect(page.getByRole("img", { name: "Éva Park" })).toHaveText("ÉP");
  await open(page, "components-avatar-group--large-team", "light");
  const count = page.getByRole("img").filter({ hasText: "+100" });
  await expect(count).toBeVisible();
  expect(await count.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("@cross-browser Channel setup keeps selections and moves focus across steps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "patterns-channel-setup--overview", "dark");
  const review = page.getByRole("button", { name: "Review selection" });
  await expect(review).toBeDisabled();
  expect(await page.locator("html").evaluate((root) => root.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Select available channels" }).click();
  await page.getByRole("button", { name: "Dismiss channel notice" }).press("Enter");
  const trigger = page.getByRole("combobox", { name: "Publishing channels" });
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await page.getByRole("option", { name: "Mobile", selected: true }).click();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  const toggle = page.getByRole("button", { name: "Where will updates appear?" });
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle.locator("svg").first()).toHaveCSS("rotate", "none");
  await expect(toggle.locator("svg").last()).toHaveCSS("rotate", "180deg");
  await review.press("Enter");
  await expect(page.getByRole("heading", { name: "Review channels" })).toBeFocused();
  await expect(page.getByText("Web", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Channels", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Choose channels" })).toBeFocused();
  await expect(trigger).toHaveText("Web");
});

test("@cross-browser MultiSelect wraps long options on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "components-multi-select--long-labels", "light");
  await page.getByRole("combobox").click();
  const list = page.getByRole("listbox");
  await expect(page.getByRole("option")).toBeVisible();
  expect(await list.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("@cross-browser workspace controls fit a narrow screen and overflowing code supports keyboard scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "components-app-switcher--long-label", "light");
  const app = page.getByRole("button", { name: /Switch app, InternationalDesign/ });
  await expect(app).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await open(page, "components-user-menu--default", "dark");
  const account = page.getByRole("button", { name: /Account, Mira Chen/ });
  await account.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Profile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await open(page, "components-code-block--long-line", "dark");
  const pane = page.getByRole("region", { name: "Build output" });
  await expect(pane).toHaveAttribute("tabindex", "0");
  await audit(page);
  await pane.focus();
  await expect(pane).toBeFocused();
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => pane.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.up("ArrowRight");
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator("#storybook-root pre")).not.toHaveAttribute("tabindex", "0");
});

test("@cross-browser password visibility and verification code editing work from the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "components-password-input--default", "dark");
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await password.fill("example");
  await password.press("Tab");
  await expect(page.getByRole("button", { name: "Show password" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(password).toHaveAttribute("type", "text");
  await page.keyboard.press("Space");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("example");
  await open(page, "components-pin-input--default", "light");
  const slots = page.getByRole("group", { name: "Verification code" }).getByRole("textbox");
  await slots.first().focus();
  await page.keyboard.insertText("012345");
  await expect(slots.first()).toHaveValue("0");
  await expect(slots.last()).toHaveValue("5");
  await slots.last().press("ArrowLeft");
  await expect(slots.nth(4)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Backspace");
  await expect(slots.last()).toHaveValue("");
  await expect(slots.nth(4)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(slots.last()).toBeFocused();
  await page.keyboard.type("9");
  await expect(slots.last()).toHaveValue("9");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("@cross-browser long donut labels stay readable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "data-visualization-donut-chart--long-labels", "dark");
  const plot = page.getByRole("group", { name: "Requests by service" });
  await plot.press("Home");
  const tooltip = plot.locator(".rai-chart-tooltip");
  await expect(tooltip).toContainText("InternationalWorkspaceNotificationsProduction");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const box = await tooltip.boundingBox();
  if (!box) throw new Error("Missing donut tooltip");
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await plot.press("End");
  await expect(tooltip).toContainText("Archive");
  await page.getByRole("button", { name: "Table view" }).click();
  await expect(page.getByRole("row", { name: "Archive 0 0%" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("@cross-browser navigate leap day and discard a blocked booking", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 620 });
  await open(page, "components-calendar--leap-month", "dark");
  await page.getByRole("button", { name: /February 28,/ }).press("ArrowRight");
  await expect(page.getByRole("button", { name: /February 29,/ })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /March 1,/ })).toBeFocused();
  await open(page, "components-date-range-picker--blocked-dates", "light");
  const trigger = page.getByRole("button", { name: /Weekday bookings/ });
  await trigger.click();
  await page.getByRole("button", { name: /October 2,/ }).click();
  await page.getByRole("button", { name: /October 5,/ }).click();
  await expect(page.getByRole("button", { name: "Apply" })).toBeDisabled();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("Select dates");
});

test("@cross-browser disabled context actions stay inactive near the viewport edge", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 360 });
  await open(page, "components-context-menu--read-only-archive", "light");
  const trigger = page.locator(".rai-context-trigger");
  const bounds = await trigger.boundingBox();
  if (!bounds) throw new Error("Missing menu trigger");
  await trigger.click({ button: "right", position: { x: bounds.width - 3, y: bounds.height - 3 } });
  const menu = page.getByRole("menu", { name: "File actions" });
  await expect(menu).toBeInViewport({ ratio: 1 });
  const archive = menu.getByRole("menuitem", { name: "Archive" });
  await expect(archive).toBeDisabled();
  await archive.click({ force: true });
  await expect(trigger).not.toContainText("Archived");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("@cross-browser the range dialog keeps its direction and localized controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 620 });
  await open(page, "components-date-range-picker--right-to-left", "dark");
  const trigger = page.getByRole("button", { name: /الفترة/ });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "الفترة" });
  await expect(dialog).toHaveCSS("direction", "rtl");
  await expect(dialog.getByRole("button", { name: "تطبيق" })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: "مسح" })).toBeVisible();
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button", { name: "إلغاء" }).click();
  await expect(trigger).toBeFocused();
});
