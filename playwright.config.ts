import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

if (process.env.E2E_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.E2E_DATABASE_URL;
  process.env.DATABASE_URL_UNPOOLED = process.env.E2E_DATABASE_URL;
}

process.env.BETTER_AUTH_URL = baseURL;

export default defineConfig({
  testDir: "./test",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});
