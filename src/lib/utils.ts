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

/** Merges conditional classes while resolving Tailwind utility conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
