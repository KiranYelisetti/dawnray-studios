import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:8960";
const local = BASE_URL.includes("127.0.0.1");

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  retries: local ? 0 : 1,
  use: { baseURL: BASE_URL },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["iPhone 13"] } },
  ],
  webServer: local ? { command: "python -m http.server 8960 --bind 127.0.0.1", url: BASE_URL, reuseExistingServer: true } : undefined,
});
