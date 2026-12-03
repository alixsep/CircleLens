"use client"

import { useMemo } from "react"

import { useToday } from "@/components/graph/use-today"
import { describeMove, findRoutes, getStrongestGoal } from "@/lib/graph/analysis"
import { getPlanContext } from "@/lib/graph/plan"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphNode } from "@/lib/graph/structure"

export function useFocus() {
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const plan = useGraphStore((state) => state.plan)
  const today = useToday()

  return useMemo(() => {
    const { focus } = plan
    if (!focus) return null

    const context = getPlanContext(plan, { nodes, edges }, today)
    const labelOf = (id: string) => context.nodeById.get(id)?.label ?? ""
    const tie = context.tieByPersonId.get(focus.personId)

    return {
      ...focus,
      target: labelOf(focus.personId),
      reached: tie !== undefined,
      direct: { nodeIds: [ME_NODE_ID, focus.personId], edgeIds: tie ? [tie.edge.id] : [] },
      routes: findRoutes(context, focus.personId).map(({ nodeIds, edgeIds, next }) => ({
        nodeIds,
        edgeIds,
        people: nodeIds.slice(1).map(labelOf),
        door: { id: nodeIds[1], label: labelOf(nodeIds[1]) },
        inTouch: context.nodeById.get(nodeIds[1])?.lastContact === today,
        next: describeMove(next, context, focus),
      })),
    }
  }, [nodes, edges, plan, today])
}

export type FocusRoute = NonNullable<ReturnType<typeof useFocus>>["routes"][number]

export function useFocusOn() {
  const today = useToday()
  const setFocus = useGraphStore((state) => state.setFocus)
  const openFocus = useWorkspaceStore((state) => state.openFocus)

  return (person: GraphNode) => {
    if (useGraphStore.getState().plan.focus?.personId !== person.id) {
      setFocus({ personId: person.id, goal: getStrongestGoal(person) }, today)
    }

    openFocus()
  }
}
