import { hasLocale } from "next-intl"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { GraphWorkspace } from "@/components/graph/workspace"
import { routing } from "@/i18n/routing"
import { createInitialGraph } from "@/lib/graph/structure"

type HomeProps = {
  params: Promise<{ locale: string }>
}

/**
 * Locale-aware home page that prepares the starter graph before the client
 * workspace takes over persistence and editing.
 */
export default async function Home({ params }: HomeProps) {
  const { locale } = await params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)

  const t = await getTranslations({ locale, namespace: "Graph" })
  const meLabel = t("initialNodes.me")
  const targetALabel = t("initialNodes.targetA")
  const targetBLabel = t("initialNodes.targetB")

  const fallbackGraph = createInitialGraph({
    me: meLabel,
    targetA: targetALabel,
    targetB: targetBLabel,
  })

  return <GraphWorkspace fallbackGraph={fallbackGraph} />
}
