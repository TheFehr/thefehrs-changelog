import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 900000,
  expect: { timeout: 30000 },
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: {
    baseURL: process.env.FOUNDRY_URL || "http://localhost:30000",
    actionTimeout: 120000,
    navigationTimeout: 120000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Foundry renders on a canvas: use full Chromium, not the headless shell.
        channel: "chromium",
        viewport: { width: 1920, height: 1080 },
        launchOptions: { args: ["--no-sandbox", "--disable-setuid-sandbox"] },
      },
    },
  ],
});
