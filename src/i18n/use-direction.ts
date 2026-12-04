import { useLocale } from "next-intl"

import { getLocaleDirection } from "./locales"

export function useDirection() {
  return getLocaleDirection(useLocale())
}
