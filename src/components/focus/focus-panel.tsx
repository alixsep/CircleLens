"use client"

import { useEffect, useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { Crosshair, X } from "lucide-react"

import { RouteCard } from "@/components/focus/route-card"
import { useFocus } from "@/components/focus/use-focus"
import { useToday } from "@/components/graph/use-today"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { getLocaleDirection } from "@/i18n/locales"
import { GOAL_METRICS, GOALS } from "@/lib/graph/analysis"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import { isolateBidi } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AppLocale } from "@/i18n/locales"
import type { ReactNode } from "react"

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="bg-shade-2 text-text-muted text-app-sm flex items-start gap-2 rounded-xl p-3 leading-relaxed">
      <Crosshair className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

export function FocusPanel() {
  const t = useTranslations("Focus")
  const analysisT = useTranslations("Analysis")
  const direction = getLocaleDirection(useLocale() as AppLocale)
  const focus = useFocus()
  const today = useToday()
  const setFocus = useGraphStore((state) => state.setFocus)
  const updateNode = useGraphStore((state) => state.updateNode)
  const setHighlight = useWorkspaceStore((state) => state.setAnalysisHighlight)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const routes = focus?.routes ?? []
  const active = routes.find((route) => route.nodeIds.join() === selectedKey) ?? routes.at(0)
  const color = focus ? ATTRIBUTE_COLORS[GOAL_METRICS[focus.goal]] : ""
  const highlight = useMemo(
    () =>
      focus && {
        color,
        pattern: "straight" as const,
        spotlight: true,
        ...(active ?? focus.direct),
      },
    [focus, active, color],
  )

  useEffect(() => {
    setHighlight(highlight)
  }, [highlight, setHighlight])

  useEffect(() => {
    return () => setHighlight(null)
  }, [setHighlight])

  if (!focus) {
    return (
      <div className="p-3 pt-0">
        <Notice>{t("empty")}</Notice>
      </div>
    )
  }

  const names = isolateBidi({ person: focus.target }, direction)
  const goalOptions = GOALS.map((goal) => ({ value: goal, label: analysisT(`${goal}Label`) }))

  return (
    <div className="@inspector:h-full flex min-h-0 max-w-full flex-col p-3 pt-0">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-text-main text-app-md truncate font-semibold">{focus.target}</h2>
          <span className="text-text-muted text-app-xs shrink-0">
            {focus.reached ? t("connected") : t("routes", { count: routes.length })}
          </span>
        </div>
        <div className="ms-auto flex items-center gap-1">
          <SegmentedControl
            label={t("goal")}
            options={goalOptions}
            value={focus.goal}
            onChange={(goal) => setFocus({ personId: focus.personId, goal }, today)}
          />
          <button
            type="button"
            className="text-text-muted hover:text-text-main hover:bg-shade-2 text-app-xs flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2 transition-colors"
            onClick={() => setFocus(undefined, today)}
          >
            <X className="size-3.5" aria-hidden="true" />
            {t("exit")}
          </button>
        </div>
      </header>

      <div className="@inspector:overflow-y-auto @inspector:pe-1 min-h-0 flex-1 scrollbar-thin">
        {focus.reached ? (
          <Notice>{t("reached", names)}</Notice>
        ) : routes.length === 0 ? (
          <Notice>{t("noRoute", names)}</Notice>
        ) : (
          <ol className="@inspector:grid-cols-3 grid gap-1.5" aria-label={t("routeList", names)}>
            {routes.map((route) => (
              <RouteCard
                key={route.nodeIds.join()}
                route={route}
                color={color}
                active={route === active}
                onSelect={() => setSelectedKey(route.nodeIds.join())}
                onTalked={() => updateNode(route.door.id, { lastContact: today })}
              />
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
