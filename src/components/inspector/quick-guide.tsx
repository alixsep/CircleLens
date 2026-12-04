"use client"

import { useTranslations } from "next-intl"

import {
  Compass,
  Crosshair,
  MousePointer2,
  Network,
  Search,
  SlidersHorizontal,
  Users,
  Waypoints,
} from "lucide-react"
import { toast } from "sonner"

import { MiniNodeVisual } from "@/components/graph/mini-node-visual"
import { useToday } from "@/components/graph/use-today"
import { Button } from "@/components/ui/button"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import { createSampleGraph } from "@/lib/graph/sample"
import { INITIAL_NODE_IDS } from "@/lib/graph/structure"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import { EdgeVisualizer } from "./edge-visualizer"

import type { LucideIcon } from "lucide-react"

const FLOW_STEPS = [
  { key: "map", icon: Network },
  { key: "estimate", icon: SlidersHorizontal },
  { key: "analyze", icon: Search },
  { key: "act", icon: Compass },
  { key: "focus", icon: Crosshair },
] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>

const METRICS = [
  { key: "wealth", color: ATTRIBUTE_COLORS.W },
  { key: "social", color: ATTRIBUTE_COLORS.R },
  { key: "status", color: ATTRIBUTE_COLORS.S },
] as const

/** Explains the graph model, controls, and analysis workflow in the empty inspector. */
export function QuickGuide() {
  const t = useTranslations("Home")
  const graphT = useTranslations("Graph")
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const today = useToday()
  const isStarter = useGraphStore((state) => state.nodes.length <= INITIAL_NODE_IDS.length)

  const loadSample = () => {
    const { replaceGraph, undo } = useGraphStore.getState()
    replaceGraph(
      createSampleGraph(
        (name) => (name === "me" ? graphT("initialNodes.me") : t(`samplePeople.${name}`)),
        today,
      ),
    )
    toast(notificationsT("sampleLoaded"), { action: { label: actionsT("undo"), onClick: undo } })
  }

  return (
    <div className="h-full min-h-0 scrollbar-thin overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-2.5 px-3 pb-4">
        <header className="pt-1">
          <div className="flex items-start gap-2.5">
            <span className="bg-shade-2 text-text-main mt-0.5 rounded-xl p-2">
              <Network className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-text-main text-app-lg font-semibold">{t("quickGuideTitle")}</h3>
              <p className="text-text-muted text-app-sm mt-0.5 max-w-2xl leading-relaxed">
                {t("quickGuideIntro")}
              </p>
            </div>
          </div>
        </header>

        {isStarter && (
          <section className="bg-shade-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl p-3">
            <Users className="text-text-muted size-4 shrink-0" aria-hidden="true" />
            <div className="min-w-48 flex-1">
              <h4 className="text-text-main text-app-md font-semibold">{t("sampleTitle")}</h4>
              <p className="text-text-muted text-app-sm leading-relaxed">{t("sampleBody")}</p>
            </div>
            <Button className="bg-shade-3 hover:bg-shade-4 shrink-0" onClick={loadSample}>
              {t("sampleButton")}
            </Button>
          </section>
        )}

        <section
          className="bg-shade-2 border-shade-3 rounded-2xl border p-3"
          aria-label={t("quickGuideVisualCaption")}
        >
          <div
            className="flex items-center justify-center gap-3 py-1.5"
            data-testid="quick-guide-visual"
            aria-hidden="true"
            dir="ltr"
          >
            <div className="flex flex-col items-center gap-1">
              <MiniNodeVisual node={{ W: 3, R: 3, S: 3 }} />
              <span className="text-app-xs text-text-main font-medium">
                {t("quickGuideVisualSelf")}
              </span>
            </div>
            <div className="relative flex h-8 w-20 items-center justify-center">
              <EdgeVisualizer edgeType={4} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <MiniNodeVisual node={{ W: 5, R: 2, S: 4 }} />
              <span className="text-app-xs text-text-muted font-medium">
                {t("quickGuideVisualPerson")}
              </span>
            </div>
          </div>
          <p className="text-text-muted text-app-xs mt-2 text-center leading-relaxed">
            {t("quickGuideVisualCaption")}
          </p>
        </section>

        <ol
          className="grid grid-cols-6 gap-1.5 @2xl:grid-cols-5"
          aria-label={t("quickGuideFlowLabel")}
        >
          {FLOW_STEPS.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className={cn(
                "bg-shade-2 flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 @2xl:col-span-1",
                index < 3 ? "col-span-2" : "col-span-3",
              )}
            >
              <span className="bg-shade-3 text-text-muted hidden size-6 shrink-0 items-center justify-center rounded-lg @md:flex">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="text-text-muted text-app-xs block tabular-nums">0{index + 1}</span>
                <span className="text-text-main text-app-sm block truncate font-medium">
                  {t(`quickGuideFlow.${key}`)}
                </span>
              </span>
            </li>
          ))}
        </ol>

        <div className="grid gap-2 @xl:grid-cols-2">
          <section className="bg-shade-2 rounded-2xl p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <Network className="text-text-muted size-3.5" aria-hidden="true" />
              <h4 className="text-text-main text-app-md font-semibold">
                {t("quickGuideMapTitle")}
              </h4>
            </div>
            <p className="text-text-muted text-app-sm leading-relaxed">{t("quickGuideMapBody")}</p>
          </section>

          <section className="bg-shade-2 rounded-2xl p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <SlidersHorizontal className="text-text-muted size-3.5" aria-hidden="true" />
              <h4 className="text-text-main text-app-md font-semibold">
                {t("quickGuideMetricsTitle")}
              </h4>
            </div>
            <p className="text-text-muted text-app-sm mb-2 leading-relaxed">
              {t("quickGuideMetricsBody")}
            </p>
            <div className="flex flex-col gap-1.5">
              {METRICS.map(({ key, color }) => (
                <div key={key} className="flex items-start gap-2">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <div className="min-w-0">
                    <span className="text-text-main text-app-sm font-medium">
                      {t(`quickGuideMetrics.${key}.label`)}
                    </span>
                    <span className="text-text-muted text-app-xs ms-1.5">
                      {t(`quickGuideMetrics.${key}.range`)}
                    </span>
                    <p className="text-text-muted text-app-xs leading-relaxed">
                      {t(`quickGuideMetrics.${key}.description`)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-shade-2 rounded-2xl p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <Waypoints className="text-text-muted size-3.5" aria-hidden="true" />
              <h4 className="text-text-main text-app-md font-semibold">
                {t("quickGuideLeverageTitle")}
              </h4>
            </div>
            <p className="text-text-muted text-app-sm leading-relaxed">
              {t("quickGuideLeverageBody")}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1 text-center" dir="ltr">
              <span className="bg-shade-3 text-text-muted text-app-xs rounded-lg px-1 py-1.5">
                {t("quickGuideLeverageScale.negative")}
              </span>
              <span className="bg-shade-3 text-text-muted text-app-xs rounded-lg px-1 py-1.5">
                {t("quickGuideLeverageScale.neutral")}
              </span>
              <span className="bg-shade-3 text-text-muted text-app-xs rounded-lg px-1 py-1.5">
                {t("quickGuideLeverageScale.positive")}
              </span>
            </div>
          </section>

          <section className="bg-shade-2 rounded-2xl p-3">
            <div className="mb-1.5 flex items-center gap-2">
              <Search className="text-text-muted size-3.5" aria-hidden="true" />
              <h4 className="text-text-main text-app-md font-semibold">
                {t("quickGuideAnalysisTitle")}
              </h4>
            </div>
            <p className="text-text-muted text-app-sm leading-relaxed">
              {t("quickGuideAnalysisBody")}
            </p>
          </section>

          <section className="bg-shade-2 rounded-2xl p-3 @xl:col-span-2">
            <div className="mb-1.5 flex items-center gap-2">
              <Crosshair className="text-text-muted size-3.5" aria-hidden="true" />
              <h4 className="text-text-main text-app-md font-semibold">
                {t("quickGuideFocusTitle")}
              </h4>
            </div>
            <p className="text-text-muted text-app-sm leading-relaxed">
              {t("quickGuideFocusBody")}
            </p>
          </section>
        </div>

        <footer className="bg-shade-2 rounded-2xl px-3 py-2.5">
          <div className="flex items-start gap-2">
            <MousePointer2
              className="text-text-muted mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-text-main text-app-sm font-medium">
                {t("quickGuideControlsTitle")}
              </p>
              <p className="text-text-muted text-app-xs mt-0.5 leading-relaxed">
                {t("quickGuideControls")}
              </p>
            </div>
          </div>
          <p className="text-text-muted/70 text-app-xs mt-2 border-t border-white/5 pt-2 leading-relaxed">
            {t("quickGuideCaveat")}
          </p>
        </footer>
      </div>
    </div>
  )
}
