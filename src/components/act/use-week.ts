"use client"

import { useMemo } from "react"

import { usePlanContext } from "@/components/graph/use-plan-context"
import { getDaysBetween } from "@/lib/date"
import { describeMove, getNetworkCapital, weighCapital } from "@/lib/graph/analysis"
import { getCapitalTrend, getStreak, getWeekProgress, WEEK_DAYS } from "@/lib/graph/plan"

const TREND_WEEKS = 8

export function useWeek() {
  const { context, plan, today } = usePlanContext()

  return useMemo(() => {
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
  }, [context, plan, today])
}

export type WeekMove = ReturnType<typeof useWeek>["moves"][number]
