import { hasLocale } from "next-intl"
import { getTranslations } from "next-intl/server"

import { getLocaleDirection } from "@/i18n/locales"
import { routing } from "@/i18n/routing"
import { BASE_PATH } from "@/lib/base-path"

import type { MetadataRoute } from "next"

const ICONS = `${BASE_PATH}/icons`

export const dynamic = "force-static"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function GET(_: Request, { params }: RouteContext<"/[locale]/manifest.webmanifest">) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return new Response(null, { status: 404 })

  const t = await getTranslations({ locale, namespace: "App.metadata" })
  const manifest: MetadataRoute.Manifest = {
    id: `${BASE_PATH}/`,
    name: t("title"),
    short_name: t("title"),
    description: t("description"),
    lang: locale,
    dir: getLocaleDirection(locale),
    start_url: `${BASE_PATH}/${locale}/`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#050505",
    theme_color: "#191919",
    icons: [
      { src: `${ICONS}/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${ICONS}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: `${ICONS}/maskable-512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }

  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } })
}
