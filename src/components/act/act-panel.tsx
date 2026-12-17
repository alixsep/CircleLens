"use client"

import { useState } from "react"
import { useFormatter, useTranslations } from "next-intl"

import { CircleCheck, Sparkles } from "lucide-react"
import { toast } from "sonner"

import { MoveCard } from "@/components/act/move-card"
import { Sparkline } from "@/components/act/sparkline"
import { useWeek } from "@/components/act/use-week"
import { useHighlight } from "@/components/graph/use-highlight"
import { DueList, useFollowUps } from "@/components/history/due-list"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { MOVES_PER_WEEK, WEEK_DAYS } from "@/lib/graph/plan"
import { useGraphStore } from "@/store/use-graph-store"

import type { WeekMove } from "@/components/act/use-week"
import type { MoveOutcome } from "@/lib/graph/analysis"
import type { ReactNode } from "react"

function getMoveKey(move: WeekMove) {
  return `${move.kind}:${move.nodeIds.join(":")}`
}

const MOVE_COUNT_OPTIONS = Array.from(
  { length: MOVES_PER_WEEK.max - MOVES_PER_WEEK.min + 1 },
  (_, index) => ({ value: MOVES_PER_WEEK.min + index, label: String(MOVES_PER_WEEK.min + index) }),
)

function StatTile({
  label,
  value,
  detail,
  children,
}: {
  label: string
  value: string
  detail: string
  children?: ReactNode
}) {
  return (
    <div className="bg-shade-2 min-w-0 rounded-xl px-2.5 py-2">
      <dt className="text-text-muted text-app-xs truncate">{label}</dt>
      <dd className="mt-0.5 flex items-center justify-between gap-2">
        <span className="text-text-main text-app-lg font-semibold tabular-nums">{value}</span>
        {children}
      </dd>
      <dd className="text-text-muted text-app-xs truncate tabular-nums">{detail}</dd>
    </div>
  )
}

export function ActPanel() {
  const t = useTranslations("Act")
  const analysisT = useTranslations("Analysis")
  const format = useFormatter()
  const week = useWeek()
  const movesPerWeek = useGraphStore((state) => state.plan.movesPerWeek)
  const setMovesPerWeek = useGraphStore((state) => state.setMovesPerWeek)
  const completeMove = useGraphStore((state) => state.completeMove)
  const undoMove = useGraphStore((state) => state.undoMove)
  const skipMove = useGraphStore((state) => state.skipMove)
  const followUps = useFollowUps(week.today)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const nextIndex = week.moves.findIndex((move) => !move.outcome)
  const selectedIndex = week.moves.findIndex((move) => getMoveKey(move) === selectedKey)
  const activeIndex = selectedIndex === -1 ? Math.max(0, nextIndex) : selectedIndex
  const active = week.moves.at(activeIndex) ?? null
  const allDone = week.moves.length > 0 && nextIndex === -1
  const daysLeft = WEEK_DAYS - week.day + 1

  useHighlight(active)

  const recordOutcome = (index: number, outcome: MoveOutcome) => {
    const checkpoint = completeMove(index, outcome, week.today)
    setSelectedKey(null)
    if (!checkpoint) return

    toast(t("recorded"), {
      action: {
        label: t("undo"),
        onClick: () => {
          if (!undoMove(checkpoint)) toast(t("undoUnavailable"))
        },
      },
    })
  }

  const skip = (index: number) => {
    if (!skipMove(index, week.today)) {
      toast(t("nothingToSwap"), { id: "nothingToSwap" })
      return
    }

    setSelectedKey(null)
  }

  return (
    <div className="@inspector:h-full flex min-h-0 max-w-full flex-col p-3 pt-0">
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-text-main text-app-md font-semibold">{t("title")}</h2>
          <span className="text-text-muted text-app-xs tabular-nums">
            {t("day", { day: week.day, total: WEEK_DAYS })}
          </span>
        </div>
        <SegmentedControl
          label={t("movesPerWeek")}
          showLabel
          className="ms-auto"
          options={MOVE_COUNT_OPTIONS}
          value={movesPerWeek}
          onChange={(count) => setMovesPerWeek(count, week.today)}
        />
      </header>

      <div className="@inspector:grid-cols-[206px_minmax(0,1fr)] @inspector:gap-6 grid min-h-0 flex-1 grid-cols-1 gap-3">
        <dl className="@inspector:grid-cols-1 @inspector:content-start grid grid-cols-3 gap-1.5">
          <StatTile
            label={t("capital")}
            value={format.number(week.capital)}
            detail={t("capitalChange", {
              change: format.number(week.change, { signDisplay: "exceptZero" }),
            })}
          >
            <Sparkline
              values={week.trend}
              label={t("capitalTrend", { count: week.trend.length, values: week.trend.join(", ") })}
            />
          </StatTile>
          <StatTile
            label={t("streak")}
            value={format.number(week.streak)}
            detail={t("streakDetail", { count: week.streak })}
          />
          <StatTile
            label={t("done")}
            value={t("progress", week.progress)}
            detail={t("daysLeft", { days: daysLeft })}
          />
        </dl>

        <div className="@inspector:overflow-y-auto @inspector:pe-1 min-h-0 min-w-0 scrollbar-thin">
          {followUps.length > 0 && (
            <DueList className="mb-3" title={t("followUp")} items={followUps} />
          )}
          {week.moves.length === 0 ? (
            <p className="bg-shade-2 text-text-muted text-app-sm flex items-center gap-2 rounded-xl p-3">
              <Sparkles className="size-4 shrink-0" aria-hidden="true" />
              {t(week.hasTies ? "caughtUp" : "empty")}
            </p>
          ) : (
            <ol className="flex flex-col gap-1.5" aria-live="polite">
              {week.moves.map((move, index) => (
                <MoveCard
                  key={getMoveKey(move)}
                  move={move}
                  active={index === activeIndex}
                  onSelect={() => setSelectedKey(getMoveKey(move))}
                  onResolve={(outcome) => recordOutcome(index, outcome)}
                  onSkip={() => skip(index)}
                />
              ))}
            </ol>
          )}
          {allDone && (
            <p className="text-text-muted text-app-xs mt-2 flex items-center gap-1.5">
              <CircleCheck className="size-3.5 shrink-0" aria-hidden="true" />
              {t("weekDone", { days: daysLeft })}
            </p>
          )}
          <p className="text-text-muted/70 text-app-xs mt-3 leading-relaxed">
            {analysisT("disclaimer")}
          </p>
        </div>
      </div>
    </div>
  )
}
