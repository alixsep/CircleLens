import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { LoadingSplashGate } from "@/components/loading-splash/gate"
import { getLocaleDirection } from "@/i18n/locales"
import { routing } from "@/i18n/routing"
import { fontVariables } from "@/lib/fonts"
import { LOADING_HINT_KEYS } from "@/lib/loading-splash/splash-screen"

import type { LoadingSplashCopy } from "@/lib/loading-splash/splash-screen"
import type { Metadata } from "next"
import type { ReactNode } from "react"

type LocaleLayoutProps = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

/** Prebuilds one route segment per supported locale. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

/** Static export only serves the locale paths generated above. */
export const dynamicParams = false

/** Builds localized metadata for the active locale, falling back when needed. */
export async function generateMetadata({
  params,
}: Pick<LocaleLayoutProps, "params">): Promise<Metadata> {
  const { locale: requestedLocale } = await params
  const locale = hasLocale(routing.locales, requestedLocale)
    ? requestedLocale
    : routing.defaultLocale
  const t = await getTranslations({ locale, namespace: "App" })

  return {
    title: t("metadata.title"),
    description: t("metadata.description"),
  }
}

/**
 * Locale-specific application shell.
 *
 * @remarks
 * Invalid locale segments render the localized 404. Valid locale segments set
 * document direction, font variables, next-intl context, and loading splash copy.
 */
export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)

  const loadingT = await getTranslations({ locale, namespace: "LoadingSplash" })
  const loadingSplashCopy: LoadingSplashCopy = {
    ariaLabel: loadingT("ariaLabel"),
    screenReader: loadingT("screenReader"),
    title: loadingT("title"),
    hints: Object.fromEntries(
      LOADING_HINT_KEYS.map((key) => [key, loadingT(`hints.${key}`)]),
    ) as LoadingSplashCopy["hints"],
  }

  return (
    <html
      lang={locale}
      dir={getLocaleDirection(locale)}
      data-theme="dark"
      className={`${fontVariables} h-full font-sans antialiased`}
    >
      <body>
        <NextIntlClientProvider>
          <LoadingSplashGate copy={loadingSplashCopy}>{children}</LoadingSplashGate>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
