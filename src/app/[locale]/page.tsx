import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { GraphWorkspace } from "@/components/graph/workspace"
import { routing } from "@/i18n/routing"
import { createInitialGraph } from "@/lib/graph/structure"

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()

  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: "Graph.initialNodes" })

  return (
    <GraphWorkspace
      fallbackGraph={createInitialGraph({
        me: t("me"),
        targetA: t("targetA"),
        targetB: t("targetB"),
      })}
    />
  )
}
