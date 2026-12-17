import { defineConfig, devices } from "@playwright/test";

const baseURL = "https://develop--tronosa.netlify.app";

export default defineConfig({
  testDir: "./tests/e2e/privacy",

  fullyParallel: false,

  forbidOnly: true,

  retries: 0,

  workers: 1,

  reporter: "list",

  outputDir: "./test-results/privacy-staging",

  use: {
    baseURL,

    trace: "retain-on-failure",

    screenshot: "only-on-failure",

    ignoreHTTPSErrors: false,
  },

  projects: [
    {
      name: "chromium-staging",

      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],
});
