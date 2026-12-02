import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5179",
    channel: "chrome",
    headless: true,
    launchOptions: {
      args: ["--disable-extensions", "--mute-audio", "--no-first-run"],
    },
    trace: "off",
  },
  webServer: [
    {
      command: "node apps/server/dist/index.js",
      url: "http://127.0.0.1:2567/health",
      reuseExistingServer: false,
      timeout: 20_000,
      env: {
        PORT: "2567",
        ALLOWED_ORIGINS: "http://127.0.0.1:5179,http://localhost:5179",
      },
    },
    {
      command: "npx vite preview --host 127.0.0.1 --port 5179 --strictPort",
      cwd: "./apps/web",
      url: "http://127.0.0.1:5179",
      reuseExistingServer: false,
      timeout: 20_000,
    },
  ],
});
