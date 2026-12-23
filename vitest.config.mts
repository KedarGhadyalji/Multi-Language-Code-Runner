import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Lets tests import the app's "@/..." paths and compile .tsx files.
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    // Backend tests run in Convex's edge runtime. Tests that need something else say so at the top
    // of the file: node for the execute route, jsdom for React components.
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
