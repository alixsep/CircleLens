"use client"

import { useId, useMemo, useState } from "react"
import { useTranslations } from "next-intl"

import { Crosshair, X } from "lucide-react"

import { RouteCard } from "@/components/focus/route-card"
import { useFocus, useFocusOn } from "@/components/focus/use-focus"
import { useHighlight } from "@/components/graph/use-highlight"
import { useToday } from "@/components/graph/use-today"
import { TagDot } from "@/components/tags/tag-chip"
import { useTagUsage } from "@/components/tags/use-tag-usage"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { useDirection } from "@/i18n/use-direction"
import { GOAL_METRICS, GOALS } from "@/lib/graph/analysis"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import { isolateBidi } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import type { ReactNode } from "react"

function getNotice(isTag: boolean, members: number, reached: boolean, routes: number) {
  if (isTag && members === 0) return "tagEmpty"
  if (reached) return isTag ? "tagReached" : "reached"
  if (routes === 0) return isTag ? "tagNoRoute" : "noRoute"

  return null
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="bg-shade-2 text-text-muted text-app-sm flex items-start gap-2 rounded-xl p-3 leading-relaxed">
      <Crosshair className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  )
}

function TagChoices() {
  const t = useTranslations("Focus")
  const { used, counts } = useTagUsage()
  const focusOn = useFocusOn()
  const headingId = useId()
  if (used.length === 0) return null

  return (
    <section className="mt-3" aria-labelledby={headingId}>
      <h3 id={headingId} className="text-text-muted text-app-sm mb-2">
        {t("tagChoices")}
      </h3>
      <ul className="flex flex-wrap gap-1.5">
        {used.map((tag) => (
          <li key={tag.id}>
            <button
              type="button"
              className="bg-shade-2 hover:bg-shade-3 text-app-sm flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2.5 transition-colors"
              onClick={() => focusOn({ tagId: tag.id })}
            >
              <TagDot color={tag.color} />
              <bdi>{tag.name}</bdi>
              <span className="text-text-muted text-app-xs tabular-nums">{counts.get(tag.id)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FocusPanel() {
  const t = useTranslations("Focus")
  const analysisT = useTranslations("Analysis")
  const direction = useDirection()
  const focus = useFocus()
  const today = useToday()
  const setFocus = useGraphStore((state) => state.setFocus)
  const updateNode = useGraphStore((state) => state.updateNode)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const routes = focus?.routes ?? []
  const active = routes.find((route) => route.nodeIds.join() === selectedKey) ?? routes.at(0)
  const color = focus ? ATTRIBUTE_COLORS[GOAL_METRICS[focus.goal]] : ""
  const lit = active ?? focus?.direct ?? null
  const highlight = useMemo(
    () => lit && { color, pattern: "straight" as const, spotlight: true, ...lit },
    [lit, color],
  )

  useHighlight(highlight)

  if (!focus) {
    return (
      <div className="p-3 pt-0">
        <Notice>{t("empty")}</Notice>
        <TagChoices />
      </div>
    )
  }

  const names = isolateBidi({ person: focus.name, tag: focus.name }, direction)
  const notice = getNotice(focus.tag !== undefined, focus.members, focus.reached, routes.length)
  const goalOptions = GOALS.map((goal) => ({ value: goal, label: analysisT(`${goal}Label`) }))

  return (
    <div className="@inspector:h-full flex min-h-0 max-w-full flex-col p-3 pt-0">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          {focus.tag && <TagDot color={focus.tag.color} className="self-center" />}
          <h2 className="text-text-main text-app-md truncate font-semibold">
            <bdi>{focus.name}</bdi>
          </h2>
          <span className="text-text-muted text-app-xs shrink-0">
            {focus.reached ? t("connected") : t("routes", { count: routes.length })}
          </span>
        </div>
        <div className="ms-auto flex items-center gap-1">
          <SegmentedControl
            label={t("goal")}
            options={goalOptions}
            value={focus.goal}
            onChange={(goal) => setFocus({ ...focus.target, goal }, today)}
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
        {focus.tag && focus.known.length > 0 && !focus.reached && (
          <p className="text-text-muted text-app-xs mb-2">
            <bdi>{t("known", { count: focus.known.length, people: focus.known.join(", ") })}</bdi>
          </p>
        )}
        {notice ? (
          <Notice>{t(notice, names)}</Notice>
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
