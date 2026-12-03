"use client"

import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import {
  Blend,
  ChevronLeft,
  ChevronRight,
  CircleDotDashed,
  Compass,
  HeartHandshake,
  Route,
  Waypoints,
} from "lucide-react"

import { PreferenceTriangle } from "@/components/analysis/preference-triangle"
import { useLenses } from "@/components/analysis/use-lenses"
import { useToday } from "@/components/graph/use-today"
import { getLocaleDirection } from "@/i18n/locales"
import { LENS_STYLES } from "@/lib/graph/analysis"
import { cn, isolateBidi } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AppLocale } from "@/i18n/locales"
import type { LensKind } from "@/lib/graph/analysis"
import type { LucideIcon } from "lucide-react"

const LENS_ICONS = {
  goalFit: Compass,
  warmPath: Route,
  bridgeRisk: Waypoints,
  reciprocityGap: HeartHandshake,
  dormantTie: CircleDotDashed,
  coverage: Blend,
} as const satisfies Record<LensKind, LucideIcon>

const stepButtonClassName =
  "text-text-muted hover:text-text-main hover:bg-shade-3 flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"

export function AnalysisPanel() {
  const t = useTranslations("Analysis")
  const direction = getLocaleDirection(useLocale() as AppLocale)
  const lenses = useLenses()
  const today = useToday()
  const weights = useGraphStore((state) => state.plan.weights)
  const setPlanWeights = useGraphStore((state) => state.setPlanWeights)
  const setHighlight = useWorkspaceStore((state) => state.setAnalysisHighlight)
  const [selectedKind, setSelectedKind] = useState<LensKind | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const active =
    lenses.find((lens) => lens.kind === selectedKind) ??
    lenses.find((lens) => lens.findings.length > 0) ??
    lenses[0]
  const findingCount = active.findings.length
  const index = Math.min(selectedIndex, Math.max(0, findingCount - 1))
  const finding = active.findings.at(index) ?? null
  const { color } = LENS_STYLES[active.kind]
  const ActiveIcon = LENS_ICONS[active.kind]

  useEffect(() => {
    setHighlight(finding)
  }, [finding, setHighlight])

  useEffect(() => {
    return () => setHighlight(null)
  }, [setHighlight])

  const selectLens = (kind: LensKind) => {
    setSelectedKind(kind)
    setSelectedIndex(0)
  }

  return (
    <div className="@inspector:h-full @inspector:grid-cols-[230px_minmax(0,1fr)] grid min-h-0 max-w-full grid-cols-1 gap-0">
      <div className="border-shade-3 @inspector:border-b-0 min-h-0 border-b">
        <PreferenceTriangle
          value={weights}
          onChange={(nextWeights) => setPlanWeights(nextWeights, today)}
        />
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden p-3 pt-0">
        <div className="mb-2">
          <h2 className="text-text-main text-app-md font-semibold">{t("title")}</h2>
          <p className="text-text-muted text-app-xs mt-0.5">{t("subtitle")}</p>
        </div>

        <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto pe-1">
          <div className="@inspector:grid-cols-[minmax(0,320px)_minmax(200px,1fr)] @inspector:items-start @inspector:gap-3 grid gap-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              {lenses.map((lens) => {
                const Icon = LENS_ICONS[lens.kind]
                const style = LENS_STYLES[lens.kind]

                return (
                  <button
                    key={lens.kind}
                    type="button"
                    aria-pressed={lens.kind === active.kind}
                    className={cn(
                      "bg-shade-2 hover:bg-shade-3 grid min-h-11 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2.5 py-1.5 text-start transition-colors",
                      lens.kind === active.kind && "bg-shade-3",
                    )}
                    onClick={() => selectLens(lens.kind)}
                  >
                    <span className="rounded-lg p-1.5" style={{ background: `${style.color}18` }}>
                      <Icon className="size-3.5" style={{ color: style.color }} />
                    </span>
                    <span className="text-text-main text-app-sm truncate font-medium">
                      {t(`lenses.${lens.kind}.title`)}
                    </span>
                    <span className="text-text-muted text-app-xs tabular-nums">
                      {t("findingCount", { count: lens.findings.length })}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="@inspector:sticky @inspector:top-0 min-w-0">
              <section className="bg-shade-2 rounded-xl p-3" aria-live="polite">
                <header className="mb-2.5 flex items-center gap-2">
                  <span className="rounded-lg p-1.5" style={{ background: `${color}18` }}>
                    <ActiveIcon className="size-3.5" style={{ color }} />
                  </span>
                  <h3 className="text-text-main text-app-sm min-w-0 flex-1 truncate font-medium">
                    {t(`lenses.${active.kind}.title`)}
                  </h3>
                  {findingCount > 1 && (
                    <span className="flex shrink-0 items-center">
                      <button
                        type="button"
                        aria-label={t("previousFinding")}
                        className={stepButtonClassName}
                        disabled={index === 0}
                        onClick={() => setSelectedIndex(index - 1)}
                      >
                        <ChevronLeft className="size-3.5 rtl:rotate-180" />
                      </button>
                      {active.findings.map((_, dotIndex) => (
                        <button
                          key={dotIndex}
                          type="button"
                          aria-label={t("findingPosition", {
                            index: dotIndex + 1,
                            total: findingCount,
                          })}
                          aria-current={dotIndex === index}
                          className="flex size-4 cursor-pointer items-center justify-center"
                          onClick={() => setSelectedIndex(dotIndex)}
                        >
                          <span
                            className="size-1.5 rounded-full transition-colors"
                            style={{
                              background: dotIndex === index ? color : "var(--color-shade-4)",
                            }}
                          />
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label={t("nextFinding")}
                        className={stepButtonClassName}
                        disabled={index === findingCount - 1}
                        onClick={() => setSelectedIndex(index + 1)}
                      >
                        <ChevronRight className="size-3.5 rtl:rotate-180" />
                      </button>
                    </span>
                  )}
                </header>
                <p className="text-text-main text-app-md leading-relaxed">
                  {finding
                    ? t(`lenses.${finding.message}`, isolateBidi(finding.values, direction))
                    : t(`lenses.${active.kind}.clear`)}
                </p>
              </section>
              <p className="text-text-muted/70 text-app-xs mt-2 px-1 leading-relaxed">
                {t("disclaimer")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
