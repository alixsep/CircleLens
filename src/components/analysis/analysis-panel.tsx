"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslations } from "next-intl"

import { Blend, CircleDotDashed, Compass, HeartHandshake, Route, Waypoints } from "lucide-react"

import { PreferenceTriangle } from "@/components/analysis/preference-triangle"
import { ANALYSIS_KINDS, analyzeGraph } from "@/lib/graph/analysis"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AnalysisKind, AnalysisRecommendation } from "@/lib/graph/analysis"
import type { LucideIcon } from "lucide-react"

const ANALYSIS_ICONS = {
  goalFit: Compass,
  warmPath: Route,
  bridgeRisk: Waypoints,
  reciprocityGap: HeartHandshake,
  dormantTie: CircleDotDashed,
  coverage: Blend,
} as const satisfies Record<AnalysisKind, LucideIcon>

function getTitle(t: ReturnType<typeof useTranslations<"Analysis">>, kind: AnalysisKind) {
  switch (kind) {
    case "goalFit":
      return t("types.goalFit.title")
    case "warmPath":
      return t("types.warmPath.title")
    case "bridgeRisk":
      return t("types.bridgeRisk.title")
    case "reciprocityGap":
      return t("types.reciprocityGap.title")
    case "dormantTie":
      return t("types.dormantTie.title")
    case "coverage":
      return t("types.coverage.title")
  }
}

function getSummary(
  t: ReturnType<typeof useTranslations<"Analysis">>,
  recommendation: AnalysisRecommendation,
) {
  const values = recommendation.values

  switch (recommendation.kind) {
    case "goalFit":
      return recommendation.state === "action"
        ? t("types.goalFit.action", { person: String(values.person) })
        : t("types.goalFit.clear")
    case "warmPath":
      return recommendation.state === "action"
        ? t("types.warmPath.action", {
            person: String(values.person),
            intermediary: String(values.intermediary),
          })
        : t("types.warmPath.clear")
    case "bridgeRisk":
      return recommendation.state === "action"
        ? t("types.bridgeRisk.action", {
            person: String(values.person),
            first: String(values.first),
            second: String(values.second),
          })
        : t("types.bridgeRisk.clear")
    case "reciprocityGap":
      return recommendation.state === "action"
        ? t("types.reciprocityGap.action", {
            source: String(values.source),
            target: String(values.target),
          })
        : t("types.reciprocityGap.clear")
    case "dormantTie":
      return recommendation.state === "action"
        ? t("types.dormantTie.action", {
            person: String(values.person),
            strength: Number(values.strength),
          })
        : t("types.dormantTie.clear")
    case "coverage":
      return recommendation.state === "action"
        ? t("types.coverage.action", {
            person: String(values.person),
            components: Number(values.components),
          })
        : t("types.coverage.clear")
  }
}

function PriorityDots({ value, color, label }: { value: number; color: string; label: string }) {
  const filledDots = Math.round(Math.max(0, Math.min(100, value)) / 10)

  return (
    <span className="grid w-8 shrink-0 grid-cols-5 gap-0.5" role="img" aria-label={label}>
      {Array.from({ length: 10 }, (_, index) => (
        <span
          key={index}
          className="size-1.5 rounded-full"
          style={{ backgroundColor: index < filledDots ? color : "var(--color-shade-4)" }}
        />
      ))}
    </span>
  )
}

/** Recommendations workspace backed by deterministic local graph analysis. */
export function AnalysisPanel() {
  const t = useTranslations("Analysis")
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const weights = useWorkspaceStore((state) => state.analysisWeights)
  const setWeights = useWorkspaceStore((state) => state.setAnalysisWeights)
  const setHighlight = useWorkspaceStore((state) => state.setAnalysisHighlight)
  const [activeKind, setActiveKind] = useState<AnalysisKind>(ANALYSIS_KINDS[0])
  const recommendations = useMemo(
    () => analyzeGraph(nodes, edges, weights),
    [nodes, edges, weights],
  )
  const active = recommendations.find((item) => item.kind === activeKind) ?? recommendations[0]

  useEffect(() => {
    if (!active) {
      setHighlight(null)
      return
    }

    setHighlight({
      kind: active.kind,
      nodeIds: active.nodeIds,
      edgeIds: active.edgeIds,
      color: active.color,
    })
  }, [active, setHighlight])

  useEffect(() => {
    return () => setHighlight(null)
  }, [setHighlight])

  if (!active) {
    return <div className="text-text-muted text-app-sm p-4 text-center">{t("notEnoughData")}</div>
  }

  return (
    <div className="inspector:h-full inspector:grid-cols-[230px_minmax(0,1fr)] grid min-h-0 max-w-full grid-cols-1 gap-0">
      <div className="border-shade-3 inspector:border-b-0 min-h-0 border-b">
        <PreferenceTriangle value={weights} onChange={setWeights} />
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden p-3 pt-0">
        <div className="mb-2 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-text-main text-app-md font-semibold">{t("title")}</h2>
            <p className="text-text-muted text-app-xs mt-0.5 leading-relaxed">{t("subtitle")}</p>
          </div>
          <span className="text-text-muted text-app-xs bg-shade-2 shrink-0 rounded-lg px-2 py-1">
            {t("lensCount")}
          </span>
        </div>

        <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto pe-1">
          <div className="inspector:grid-cols-[minmax(0,360px)_minmax(190px,1fr)] inspector:items-start inspector:gap-3 grid gap-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              {recommendations.map((recommendation) => {
                const Icon = ANALYSIS_ICONS[recommendation.kind]
                const selected = recommendation.kind === active.kind
                const priorityLabel =
                  recommendation.state === "action"
                    ? t("priority", { score: recommendation.priority })
                    : t("clear")

                return (
                  <button
                    key={recommendation.id}
                    type="button"
                    aria-pressed={selected}
                    className={cn(
                      "bg-shade-2 hover:bg-shade-3 grid min-h-13 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2.5 py-2 text-start transition-colors",
                      selected && "bg-shade-3",
                    )}
                    onClick={() => setActiveKind(recommendation.kind)}
                  >
                    <span
                      className="rounded-lg p-1.5"
                      style={{ background: `${recommendation.color}18` }}
                    >
                      <Icon className="size-3.5" style={{ color: recommendation.color }} />
                    </span>
                    <span className="min-w-0">
                      <span className="text-text-main text-app-sm block truncate font-medium">
                        {getTitle(t, recommendation.kind)}
                      </span>
                      <span className="text-text-muted text-app-xs mt-0.5 block truncate tabular-nums">
                        {priorityLabel}
                      </span>
                    </span>
                    <PriorityDots
                      value={recommendation.priority}
                      color={recommendation.color}
                      label={priorityLabel}
                    />
                  </button>
                )
              })}
            </div>

            <section
              className="bg-shade-3 inspector:sticky inspector:top-0 rounded-xl border-s-2 p-3"
              style={{ borderInlineStartColor: active.color }}
              aria-live="polite"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-text-main text-app-xs tracking-control font-semibold uppercase">
                  {t("nextMove")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full" style={{ background: active.color }} />
                  <span className="text-text-muted text-app-xs truncate font-medium">
                    {getTitle(t, active.kind)}
                  </span>
                </span>
              </div>
              <p className="text-text-main text-app-md leading-relaxed">{getSummary(t, active)}</p>
              <p className="text-text-muted/70 text-app-xs mt-3 border-t border-white/10 pt-2 leading-relaxed">
                {t("disclaimer")}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
