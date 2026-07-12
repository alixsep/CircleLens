import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

const ignoredDirs = [
  "node_modules/**",
  ".next/**",
  "coverage/**",
  "e2e/**",
  ".features-gen/**",
  ".tmp/**",
  ".temp/**",
  "tmp/**",
  "temp/**",
]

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

    include: ["**/*.{test,spec}.{ts,tsx}"],

    exclude: [...ignoredDirs, "out/**", "build/**", "dist/**"],

    coverage: {
      provider: "v8",
      reporter: ["text", "html"],

      exclude: [
        ...ignoredDirs,
        "next.config.*",
        "eslint.config.*",
        "postcss.config.*",
        "vitest.config.*",
        "playwright.config.*",
      ],
    },
  },
})
