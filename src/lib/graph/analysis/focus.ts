import { ME_NODE_ID } from "@/lib/graph/structure"

import { getGoalScore, getReachThrough, getWarmestRoutes, rankBy } from "./context"
import { isEngaged } from "./strategy"
import { ANALYSIS_THRESHOLDS, getFocusKey, getMovePeople, GOALS, ROUTE_LIMIT } from "./types"

import type { AnalysisContext, Tie } from "./context"
import type { Aim, Focus, FocusTarget, Goal, PlannedMove } from "./types"
import type { GraphNode } from "@/lib/graph/structure"

type Route = { nodeIds: string[]; edgeIds: string[]; next: PlannedMove }

const routeCache = new WeakMap<AnalysisContext, Map<string, Route[]>>()

export function getFocusTargets(people: GraphNode[], target: FocusTarget) {
  return "personId" in target
    ? people.filter((person) => person.id === target.personId)
    : people.filter((person) => person.tags?.includes(target.tagId))
}

export function getStrongestGoal(people: GraphNode[]): Goal {
  const strength = (goal: Goal) =>
    people.reduce((sum, person) => sum + getGoalScore(person, goal), 0)

  return GOALS.reduce((best, goal) => (strength(goal) > strength(best) ? goal : best))
}

function getNextMove(tie: Tie, nextId: string): PlannedMove {
  if (tie.overdue < 1) return { kind: "introduce", personId: nextId, partnerId: tie.person.id }

  return {
    kind: tie.edge.type >= ANALYSIS_THRESHOLDS.closeTie ? "keep" : "revive",
    personId: tie.person.id,
  }
}

function getStanding(person: GraphNode | undefined, goal: Goal) {
  const { standing } = ANALYSIS_THRESHOLDS

  return 1 - standing + standing * (person ? getGoalScore(person, goal) : 0)
}

function findNextRoute(context: AnalysisContext, targets: string[], goal: Goal, used: Set<string>) {
  const { ties, tieByPersonId, nodeById } = context
  const toward = getWarmestRoutes(context.adjacency, {
    from: targets,
    stopAt: new Set(tieByPersonId.keys()),
    weigh: (id) =>
      getStanding(nodeById.get(id), goal) * (used.has(id) ? ANALYSIS_THRESHOLDS.overlap : 1),
  })
  const doors = ties.flatMap((tie) => {
    const remaining = toward.reach.get(tie.person.id)
    if (remaining === undefined || used.has(tie.person.id) || !isEngaged(tie)) return []

    const first = { nodeId: tie.person.id, edge: tie.edge }
    const reach =
      (getReachThrough(context, ME_NODE_ID, first) * remaining) / Math.max(1, tie.overdue)

    return { tie, reach }
  })
  const [best] = rankBy(
    doors,
    ({ reach }) => reach,
    ({ tie }) => tie.person,
  )
  if (!best) return null

  const nodeIds = [ME_NODE_ID, best.tie.person.id]
  const edgeIds = [best.tie.edge.id]

  for (let step = toward.previousStep.get(best.tie.person.id); step;) {
    nodeIds.push(step.nodeId)
    edgeIds.push(step.edge.id)
    step = toward.previousStep.get(step.nodeId)
  }

  return { nodeIds, edgeIds, next: getNextMove(best.tie, nodeIds[2]) }
}

function searchRoutes(context: AnalysisContext, focus: Focus) {
  const targets = getFocusTargets(context.people, focus)
    .filter((person) => !context.tieByPersonId.has(person.id))
    .map((person) => person.id)
  const used = new Set<string>()
  const routes: Route[] = []

  while (targets.length > 0 && routes.length < ROUTE_LIMIT) {
    const route = findNextRoute(context, targets, focus.goal, used)
    if (!route) break

    routes.push(route)
    route.nodeIds.slice(1).forEach((id) => used.add(id))
  }

  return routes
}

export function findRoutes(context: AnalysisContext, focus: Focus): Route[] {
  const cached = routeCache.get(context) ?? new Map<string, Route[]>()
  const key = `${getFocusKey(focus)}:${focus.goal}`
  const routes = cached.get(key) ?? searchRoutes(context, focus)

  routeCache.set(context, cached.set(key, routes))
  return routes
}

function isSameMove(first: PlannedMove, second: PlannedMove) {
  return (
    first.kind === second.kind && getMovePeople(first).join(":") === getMovePeople(second).join(":")
  )
}

export function getAim(move: PlannedMove, context: AnalysisContext, focus: Focus) {
  const route = findRoutes(context, focus).find(({ next }) => isSameMove(next, move))
  if (!route) return undefined

  const aim: Aim = move.kind === "introduce" ? focus.goal : "warmUp"
  return { aim, towardId: route.nodeIds.at(-1)! }
}
