import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import prettierRecommended from "eslint-plugin-prettier/recommended"
import simpleImportSort from "eslint-plugin-simple-import-sort"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  {
    plugins: {
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            // Side effect imports.
            // Example: import "server-only"
            // Example: import "./globals.css"
            ["^\\u0000"],

            // Node.js builtins.
            // Example: import path from "node:path"
            // Example: import { readFile } from "node:fs/promises"
            ["^node:"],

            // React and Next.js imports.
            // Example: import React from "react"
            // Example: import Link from "next/link"
            // Example: import type { Metadata } from "next"
            ["^react$", "^react/", "^next", "^next/"],

            // External packages.
            // Example: import { z } from "zod"
            // Example: import clsx from "clsx"
            // Example: import { cva } from "class-variance-authority"
            ["^@?\\w"],

            // Internal alias imports.
            // Example: import { Button } from "@/components/ui/button"
            // Example: import { cn } from "@/lib/utils"
            ["^@/"],

            // Parent directory imports.
            // Example: import { something } from "../something"
            // Example: import { config } from "../../config"
            ["^\\.\\.(?!/?$)", "^\\.\\./?$"],

            // Same-folder relative imports.
            // Example: import { helper } from "./helper"
            // Example: import { Card } from "./card"
            ["^\\./(?=.*/)(?!/?$)", "^\\.(?!/?$)", "^\\./?$"],

            // Type-only imports.
            // Example: import type { User } from "@/types/user"
            // Example: import type { ComponentProps } from "react"
            ["^.+\\u0000$"],

            // Style imports.
            // Example: import "./page.css"
            // Example: import styles from "./page.module.scss"
            ["^.+\\.s?css$"],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
    },
  },

  globalIgnores([
    // Next
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",

    // Playwright and BDD
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
    ".features-gen/**",

    // Coverage
    "coverage/**",

    // Temporary work directories
    ".tmp/**",
    ".temp/**",
    "tmp/**",
    "temp/**",

    // Environment-owned metadata directories
    ".agents/**",
    ".codex/**",
  ]),

  // Keep Prettier LAST so it disables ESLint rules that conflict with Prettier.
  prettierRecommended,
])

export default eslintConfig
