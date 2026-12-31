/**
 * @file Build and exercise a clean Next.js consumer of the packed library. Remove the temporary project on exit.
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { packRelease } from "./pack-release.ts";
import { chromium, expect } from "@playwright/test";

const dir = mkdtempSync(join(tmpdir(), "rai-next-"));
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" };

/** Run pnpm in the temporary consumer. */
function run(args: string[]) {
  execFileSync("pnpm", args, { cwd: dir, env, stdio: "inherit" });
}
try {
  // Copy only the app and config so the temporary consumer starts without local dependencies or build output.
  for (const input of ["app", "package.json", "postcss.config.ts", "tsconfig.json"]) {
    cpSync(join("test/next", input), join(dir, input), { recursive: true });
  }
  const archive = join(dir, "rai.tgz");
  const candidate = process.argv[2];
  if (candidate) cpSync(candidate, archive);
  else packRelease(archive);
  run(["install", "--ignore-scripts", "--prefer-offline", "--no-frozen-lockfile"]);
  run(["exec", "next", "build"]);
  const next = createRequire(join(dir, "package.json"))("next");
  const app = next({ dev: false, dir });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  try {
    await new Promise<void>((resolve, reject) =>
      server.once("error", reject).listen(0, "127.0.0.1", resolve),
    );
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = "http://127.0.0.1:" + address.port;
    const html = await (await fetch(url)).text();
    assert.match(html, />Connected</);
    assert.match(html, />Continue</);
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.goto(url);
      for (const family of ["Geist Variable", "Geist Mono Variable"]) {
        const loaded = await page.evaluate(async (name) => {
          const faces = await document.fonts.load(`400 16px "${name}"`, "Rai");
          return faces.length > 0 && faces.every((face) => face.status === "loaded");
        }, family);
        assert.ok(loaded, family + " should load from the packed stylesheet");
      }
      await expect(page.getByRole("img", { name: "Rai" })).toBeVisible();
      const button = page.getByRole("button", { name: "Continue" });
      await expect(page.getByText("Connected")).toHaveCSS("display", "inline-flex");
      await expect(page.locator(".rai-filter-bar")).toHaveCSS("display", "flex");
      await expect(button).toHaveCSS("height", "40px");
      await expect(page.getByRole("main")).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await button.click();
      await expect(page.getByRole("button", { name: "Ready" })).toBeVisible();
      await page.getByRole("button", { name: "Switch app, Studio" }).click();
      await page.getByRole("menuitem", { name: "Library" }).click();
      await expect(page.getByRole("button", { name: "Switch app, Library" })).toBeVisible();
      await page.getByRole("button", { name: "Account, Mira" }).click();
      await expect(page.getByRole("menuitem", { name: "Preferences" })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "Preferences" })).toHaveCSS(
        "display",
        "flex",
      );
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Account, Mira" })).toBeFocused();
      assert.deepEqual(errors, []);
      console.log("Next.js package, server rendering, Tailwind and hydration passed.");
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
    await app.close();
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
