import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "test/browser",
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" }, grep: /@cross-browser/ },
    { name: "webkit", use: { browserName: "webkit" }, grep: /@cross-browser/ },
  ],
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  updateSnapshots: "none",
  snapshotPathTemplate: "{testDir}/snapshots/{arg}{ext}",
  expect: { toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.001 } },
  use: {
    baseURL: "http://127.0.0.1:6189",
    viewport: { width: 1280, height: 840 },
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "python3 -m http.server 6189 --bind 127.0.0.1 --directory storybook-static",
    url: "http://127.0.0.1:6189/index.json",
    stderr: "ignore",
  },
});
