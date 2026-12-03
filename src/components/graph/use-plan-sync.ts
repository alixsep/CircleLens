"use client"

import { useEffect } from "react"

import { useToday } from "@/components/graph/use-today"
import { useGraphStore } from "@/store/use-graph-store"

export function usePlanSync() {
  const today = useToday()

  useEffect(() => {
    const sync = () => {
      const state = useGraphStore.getState()
      if (state.nodes.length > 0) state.syncPlan(today)
    }

    sync()

    return useGraphStore.subscribe((state, previous) => {
      if (state.nodes !== previous.nodes || state.edges !== previous.edges) sync()
    })
  }, [today])
}
