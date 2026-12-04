"use client"

import { useMemo } from "react"

import { useToday } from "@/components/graph/use-today"
import { getPlanContext } from "@/lib/graph/plan"
import { useGraphStore } from "@/store/use-graph-store"

export function usePlanContext() {
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const plan = useGraphStore((state) => state.plan)
  const today = useToday()
  const context = useMemo(
    () => getPlanContext(plan, { nodes, edges }, today),
    [plan, nodes, edges, today],
  )

  return { context, plan, today }
}
