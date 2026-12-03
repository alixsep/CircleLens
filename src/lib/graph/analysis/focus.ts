import { ME_NODE_ID } from "@/lib/graph/structure"

import { getGoalScore, getReachThrough, getWarmestRoutes, rankBy } from "./context"
import { isEngaged } from "./strategy"
import { ANALYSIS_THRESHOLDS, getMovePeople, GOALS, ROUTE_LIMIT } from "./types"

import type { AnalysisContext, Tie } from "./context"
import type { Aim, Focus, Goal, PlannedMove } from "./types"
import type { GraphNode } from "@/lib/graph/structure"

export type Route = { nodeIds: string[]; edgeIds: string[]; reach: number; next: PlannedMove }

export function getStrongestGoal(person: GraphNode): Goal {
  return GOALS.reduce((best, goal) =>
    getGoalScore(person, goal) > getGoalScore(person, best) ? goal : best,
  )
}

function getNextMove(tie: Tie, nextId: string): PlannedMove {
  if (tie.overdue < 1) return { kind: "introduce", personId: nextId, partnerId: tie.person.id }

  return {
    kind: tie.edge.type >= ANALYSIS_THRESHOLDS.closeTie ? "keep" : "revive",
    personId: tie.person.id,
  }
}

export function findRoutes(context: AnalysisContext, targetId: string): Route[] {
  const { ties, tieByPersonId } = context
  if (tieByPersonId.has(targetId)) return []

  const toward = getWarmestRoutes(context.adjacency, targetId, new Set(tieByPersonId.keys()))
  const doors = ties.flatMap((tie) => {
    const remaining = toward.reach.get(tie.person.id)
    if (remaining === undefined || !isEngaged(tie)) return []

    const first = { nodeId: tie.person.id, edge: tie.edge }
    const reach =
      (getReachThrough(context, ME_NODE_ID, first) * remaining) / Math.max(1, tie.overdue)

    return { tie, reach }
  })

  return rankBy(
    doors,
    ({ reach }) => reach,
    ({ tie }) => tie.person,
  )
    .slice(0, ROUTE_LIMIT)
    .map(({ tie, reach }) => {
      const nodeIds = [ME_NODE_ID, tie.person.id]
      const edgeIds = [tie.edge.id]

      for (let step = toward.previousStep.get(tie.person.id); step;) {
        nodeIds.push(step.nodeId)
        edgeIds.push(step.edge.id)
        step = toward.previousStep.get(step.nodeId)
      }

      return { nodeIds, edgeIds, reach, next: getNextMove(tie, nodeIds[2]) }
    })
}

function isSameMove(first: PlannedMove, second: PlannedMove) {
  return (
    first.kind === second.kind && getMovePeople(first).join(":") === getMovePeople(second).join(":")
  )
}

export function getAim(move: PlannedMove, context: AnalysisContext, focus: Focus): Aim | undefined {
  const aimed = findRoutes(context, focus.personId).some(({ next }) => isSameMove(next, move))
  if (!aimed) return undefined

  return move.kind === "introduce" ? focus.goal : "warmUp"
}
