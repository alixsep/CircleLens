import { ME_NODE_ID } from "@/lib/graph/structure"

import { clampPriority, getGoalFit, resolvePath } from "./context"
import { ANALYSIS_COLORS } from "./types"

import type { AnalysisContext } from "./context"
import type { AnalysisRecommendation } from "./types"

export function analyzeGoalFit(context: AnalysisContext): AnalysisRecommendation {
  const { people, shortestFromSelf, weights } = context
  const candidate = [...people].sort((a, b) => {
    const aDistance = shortestFromSelf.distance.get(a.id) ?? 6
    const bDistance = shortestFromSelf.distance.get(b.id) ?? 6
    const aScore = getGoalFit(a, weights) / Math.max(1, aDistance)
    const bScore = getGoalFit(b, weights) / Math.max(1, bDistance)

    return bScore - aScore || a.label.localeCompare(b.label)
  })[0]
  const path = candidate
    ? resolvePath(ME_NODE_ID, candidate.id, shortestFromSelf.previous)
    : { nodeIds: context.selfNode ? [context.selfNode.id] : [], edgeIds: [] }

  return {
    id: "goalFit",
    kind: "goalFit",
    state: candidate ? "action" : "clear",
    priority: candidate ? clampPriority(35 + getGoalFit(candidate, weights) * 65) : 0,
    values: { person: candidate?.label ?? "" },
    nodeIds: path.nodeIds,
    edgeIds: path.edgeIds,
    color: ANALYSIS_COLORS.goalFit,
  }
}

export function analyzeWarmPath(context: AnalysisContext): AnalysisRecommendation {
  const { people, shortestFromSelf, weights } = context
  const candidate = [...people]
    .filter((node) => (shortestFromSelf.distance.get(node.id) ?? 0) >= 2)
    .sort((a, b) => {
      const aDistance = shortestFromSelf.distance.get(a.id) ?? 6
      const bDistance = shortestFromSelf.distance.get(b.id) ?? 6

      return (
        getGoalFit(b, weights) / bDistance - getGoalFit(a, weights) / aDistance ||
        a.label.localeCompare(b.label)
      )
    })[0]
  const path = candidate
    ? resolvePath(ME_NODE_ID, candidate.id, shortestFromSelf.previous)
    : { nodeIds: context.selfNode ? [context.selfNode.id] : [], edgeIds: [] }
  const intermediary = path.nodeIds.length > 2 ? context.nodeById.get(path.nodeIds[1]) : undefined

  return {
    id: "warmPath",
    kind: "warmPath",
    state: candidate ? "action" : "clear",
    priority: candidate
      ? clampPriority(
          30 +
            getGoalFit(candidate, weights) * 55 -
            ((shortestFromSelf.distance.get(candidate.id) ?? 2) - 2) * 8,
        )
      : 0,
    values: {
      person: candidate?.label ?? "",
      intermediary: intermediary?.label ?? "",
    },
    nodeIds: path.nodeIds,
    edgeIds: path.edgeIds,
    color: ANALYSIS_COLORS.warmPath,
  }
}
