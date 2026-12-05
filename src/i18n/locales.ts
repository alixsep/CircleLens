export const SUPPORTED_LOCALES = [
  "en",
  "fr",
  "es",
  "de",
  "pt",
  "ja",
  "zh",
  "hi",
  "ar",
  "fa",
] as const
export type AppLocale = (typeof SUPPORTED_LOCALES)[number]
export const DEFAULT_LOCALE = "en" satisfies AppLocale
const RTL_LOCALES = ["fa", "ar"] as const satisfies readonly AppLocale[]

export const LOCALE_NAMES = {
  en: "English",
  fa: "فارسی",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  pt: "Português",
  ar: "العربية",
  hi: "हिन्दी",
  zh: "简体中文",
  ja: "日本語",
} as const satisfies Record<AppLocale, string>

export const LEGACY_ENCODINGS = {
  en: "windows-1252",
  fr: "windows-1252",
  es: "windows-1252",
  de: "windows-1252",
  pt: "windows-1252",
  ja: "shift_jis",
  zh: "gbk",
  hi: "windows-1252",
  ar: "windows-1256",
  fa: "windows-1256",
} as const satisfies Record<AppLocale, string>

export function getLocaleDirection(locale: AppLocale) {
  return (RTL_LOCALES as readonly AppLocale[]).includes(locale) ? "rtl" : "ltr"
}
