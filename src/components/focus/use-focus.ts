"use client"

import { useMemo } from "react"

import { usePlanContext } from "@/components/graph/use-plan-context"
import { useToday } from "@/components/graph/use-today"
import {
  describeMove,
  findRoutes,
  getFocusTargets,
  getStrongestGoal,
  isFocusedOn,
} from "@/lib/graph/analysis"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { FocusTarget } from "@/lib/graph/analysis"

export function useFocus() {
  const { context, plan, today } = usePlanContext()
  const tags = useGraphStore((state) => state.tags)
  const { focus } = plan

  return useMemo(() => {
    if (!focus) return null

    const labelOf = (id: string) => context.nodeById.get(id)?.label ?? ""
    const { goal, ...target } = focus
    const tag = "tagId" in target ? tags.find(({ id }) => id === target.tagId) : undefined
    const members = getFocusTargets(context.people, target)
    const ties = members.flatMap((person) => context.tieByPersonId.get(person.id) ?? [])
    const direct = !tag && ties[0]

    return {
      goal,
      target,
      tag,
      name: "tagId" in target ? (tag?.name ?? "") : labelOf(target.personId),
      members: members.length,
      known: ties.map((tie) => tie.person.label),
      reached: members.length > 0 && ties.length === members.length,
      direct: direct
        ? { nodeIds: [ME_NODE_ID, direct.person.id], edgeIds: [direct.edge.id] }
        : null,
      routes: findRoutes(context, focus).map(({ nodeIds, edgeIds, next }) => ({
        nodeIds,
        edgeIds,
        people: nodeIds.slice(1).map(labelOf),
        door: { id: nodeIds[1], label: labelOf(nodeIds[1]) },
        inTouch: context.nodeById.get(nodeIds[1])?.lastContact === today,
        next: describeMove(next, context, focus),
      })),
    }
  }, [context, focus, tags, today])
}

export type FocusRoute = NonNullable<ReturnType<typeof useFocus>>["routes"][number]

export function useFocusOn() {
  const today = useToday()
  const setFocus = useGraphStore((state) => state.setFocus)
  const openView = useWorkspaceStore((state) => state.openView)

  return (target: FocusTarget) => {
    const { nodes, plan } = useGraphStore.getState()
    if (!isFocusedOn(plan.focus, target)) {
      setFocus({ ...target, goal: getStrongestGoal(getFocusTargets(nodes, target)) }, today)
    }

    openView("focus")
  }
}
