"use client"

import { useMemo } from "react"

import { usePlanContext } from "@/components/graph/use-plan-context"
import { useToday } from "@/components/graph/use-today"
import { describeMove, findRoutes, getStrongestGoal } from "@/lib/graph/analysis"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphNode } from "@/lib/graph/structure"

export function useFocus() {
  const { context, plan, today } = usePlanContext()
  const { focus } = plan

  return useMemo(() => {
    if (!focus) return null

    const labelOf = (id: string) => context.nodeById.get(id)?.label ?? ""
    const tie = context.tieByPersonId.get(focus.personId)

    return {
      ...focus,
      target: labelOf(focus.personId),
      reached: tie !== undefined,
      direct: { nodeIds: [ME_NODE_ID, focus.personId], edgeIds: tie ? [tie.edge.id] : [] },
      routes: findRoutes(context, focus).map(({ nodeIds, edgeIds, next }) => ({
        nodeIds,
        edgeIds,
        people: nodeIds.slice(1).map(labelOf),
        door: { id: nodeIds[1], label: labelOf(nodeIds[1]) },
        inTouch: context.nodeById.get(nodeIds[1])?.lastContact === today,
        next: describeMove(next, context, focus),
      })),
    }
  }, [context, focus, today])
}

export type FocusRoute = NonNullable<ReturnType<typeof useFocus>>["routes"][number]

export function useFocusOn() {
  const today = useToday()
  const setFocus = useGraphStore((state) => state.setFocus)
  const openView = useWorkspaceStore((state) => state.openView)

  return (person: GraphNode) => {
    if (useGraphStore.getState().plan.focus?.personId !== person.id) {
      setFocus({ personId: person.id, goal: getStrongestGoal(person) }, today)
    }

    openView("focus")
  }
}
