import { clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

import type { ClassValue } from "clsx"

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["app-xs", "app-sm", "app-md", "app-lg"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const RTL_LETTER = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u
const LTR_LETTER = /(?![\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff])\p{L}/u

/** Isolates values written in the opposite direction so they cannot reorder the sentence. */
export function isolateBidi<T extends Record<string, string | number>>(
  values: T,
  direction: "ltr" | "rtl",
): T {
  const foreignLetter = direction === "ltr" ? RTL_LETTER : LTR_LETTER

  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === "string" && foreignLetter.test(value) ? `\u2068${value}\u2069` : value,
    ]),
  ) as T
}

export function hashToUnit(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }

  return hash / 2 ** 32
}

export function orNothing<T>(values: T[]) {
  return values.length > 0 ? values : undefined
}

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}
