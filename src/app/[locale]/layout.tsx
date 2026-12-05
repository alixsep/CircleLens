import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { LoadingSplashGate } from "@/components/loading-splash/gate"
import { getLocaleDirection } from "@/i18n/locales"
import { routing } from "@/i18n/routing"
import { BASE_PATH } from "@/lib/base-path"
import { fontVariables } from "@/lib/fonts"
import { LOADING_HINT_KEYS } from "@/lib/loading-splash/splash-screen"

import type { LoadingSplashCopy } from "@/lib/loading-splash/splash-screen"
import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

type LocaleLayoutProps = {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export const viewport: Viewport = { themeColor: "#191919" }

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export const dynamicParams = false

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
    manifest: `${BASE_PATH}/${locale}/manifest.webmanifest`,
    appleWebApp: { title: t("metadata.title"), statusBarStyle: "black" },
  }
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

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
