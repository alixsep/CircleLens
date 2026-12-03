"use client"

import { useMemo } from "react"

import { useToday } from "@/components/graph/use-today"
import { getDaysBetween } from "@/lib/date"
import { describeMove, getNetworkCapital, weighCapital } from "@/lib/graph/analysis"
import {
  getCapitalTrend,
  getPlanContext,
  getStreak,
  getWeekProgress,
  WEEK_DAYS,
} from "@/lib/graph/plan"
import { useGraphStore } from "@/store/use-graph-store"

const TREND_WEEKS = 8

export function useWeek() {
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const plan = useGraphStore((state) => state.plan)
  const today = useToday()

  return useMemo(() => {
    const context = getPlanContext(plan, { nodes, edges }, today)
    const capital = getNetworkCapital(context)
    const { week } = plan

    return {
      today,
      capital,
      change: week ? capital - weighCapital(week.capital, plan.weights) : 0,
      hasTies: context.ties.length > 0,
      day: week ? Math.min(WEEK_DAYS, getDaysBetween(week.start, today) + 1) : 1,
      progress: week ? getWeekProgress(week) : { done: 0, total: 0 },
      streak: getStreak(plan),
      trend: getCapitalTrend(plan, capital, TREND_WEEKS),
      moves: (week?.moves ?? []).map((move) => ({
        ...describeMove(move, context, plan.focus),
        outcome: move.outcome,
      })),
    }
  }, [nodes, edges, plan, today])
}

export type WeekMove = ReturnType<typeof useWeek>["moves"][number]
