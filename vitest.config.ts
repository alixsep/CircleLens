import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    css: true,
    include: ["**/*.test.ts", "**/*.test.tsx", "**/*.spec.ts", "**/*.spec.tsx"],
    exclude: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "dist/**",
      "coverage/**",
      "e2e/**",
      ".features-gen/**",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      exclude: [
        ".next/**",
        "coverage/**",
        "node_modules/**",
        "e2e/**",
        ".features-gen/**",
        "next.config.*",
        "eslint.config.*",
        "postcss.config.*",
        "vitest.config.*",
        "playwright.config.*",
      ],
    },
  },
})
