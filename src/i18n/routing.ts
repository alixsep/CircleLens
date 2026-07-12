import { defineRouting } from "next-intl/routing"

import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "./locales"

/** Shared next-intl routing contract for middleware, navigation, and layouts. */
export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
})
