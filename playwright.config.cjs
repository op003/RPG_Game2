const { defineConfig } = require("@playwright/test");
const bundled = require("@sparticuz/chromium").default;
module.exports = defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  expect: { timeout: 10000 },
  use: {
    baseURL: "http://127.0.0.1:8080",
    viewport: { width: 1440, height: 1000 },
    headless: true,
    launchOptions: process.env.CHROMIUM_PATH
      ? {
          executablePath: process.env.CHROMIUM_PATH,
          args: bundled.args.filter(
            (arg) =>
              ![
                "--disable-web-security",
                "--allow-running-insecure-content",
              ].includes(arg),
          ),
        }
      : {},
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:8080",
    reuseExistingServer: true,
  },
});
