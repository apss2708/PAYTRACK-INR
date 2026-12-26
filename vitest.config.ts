import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    // Playwright specs live in e2e/ and run via `npm run test:e2e`.
    exclude: ["**/node_modules/**", "**/e2e/**"],
  },
});
