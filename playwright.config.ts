import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3102",
  },
  webServer: {
    command: "npm run build && PORT=3102 npm start",
    url: "http://localhost:3102",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
