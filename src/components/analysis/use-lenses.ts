"use client"

import { useMemo } from "react"

import { useToday } from "@/components/graph/use-today"
import { analyzeLenses } from "@/lib/graph/analysis"
import { getPlanContext } from "@/lib/graph/plan"
import { useGraphStore } from "@/store/use-graph-store"

export function useLenses() {
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const plan = useGraphStore((state) => state.plan)
  const today = useToday()

  return useMemo(
    () => analyzeLenses(getPlanContext(plan, { nodes, edges }, today)),
    [nodes, edges, plan, today],
  )
}
