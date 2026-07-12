import { getOppositeNodeId, ME_NODE_ID } from "@/lib/graph/structure"

import { clampPriority, getDirectedLeverage, getGoalFit } from "./context"
import { ANALYSIS_COLORS } from "./types"

import type { AnalysisContext } from "./context"
import type { AnalysisRecommendation } from "./types"
import type { GraphRuntimeNode } from "@/lib/graph/structure"

export function analyzeReciprocityGap(context: AnalysisContext): AnalysisRecommendation {
  const candidate = [...context.edges]
    .map((edge) => ({
      edge,
      gap: Math.abs(edge.leverage.sourceToTarget - edge.leverage.targetToSource),
    }))
    .sort(
      (a, b) => b.gap - a.gap || b.edge.type - a.edge.type || a.edge.id.localeCompare(b.edge.id),
    )[0]
  const source = candidate ? context.nodeById.get(candidate.edge.source) : undefined
  const target = candidate ? context.nodeById.get(candidate.edge.target) : undefined

  return {
    id: "reciprocityGap",
    kind: "reciprocityGap",
    state: candidate && candidate.gap > 0 ? "action" : "clear",
    priority: candidate && candidate.gap > 0 ? clampPriority(40 + candidate.gap * 15) : 0,
    values: {
      source: source?.label ?? "",
      target: target?.label ?? "",
      gap: candidate?.gap ?? 0,
    },
    nodeIds: candidate ? [candidate.edge.source, candidate.edge.target] : [],
    edgeIds: candidate ? [candidate.edge.id] : [],
    color: ANALYSIS_COLORS.reciprocityGap,
  }
}

export function analyzeDormantTie(context: AnalysisContext): AnalysisRecommendation {
  const candidate = [...context.edges]
    .filter((edge) => edge.type <= 2)
    .map((edge) => {
      const source = context.nodeById.get(edge.source)
      const target = context.nodeById.get(edge.target)
      const focus = [source, target]
        .filter((node): node is GraphRuntimeNode => Boolean(node && node.id !== ME_NODE_ID))
        .sort((a, b) => getGoalFit(b, context.weights) - getGoalFit(a, context.weights))[0]
      const incoming = focus
        ? getDirectedLeverage(edge, getOppositeNodeId(edge, focus.id) ?? edge.source)
        : 0

      return {
        edge,
        focus,
        score:
          (focus ? getGoalFit(focus, context.weights) : 0) * 60 +
          (3 - edge.type) * 12 +
          incoming * 3,
      }
    })
    .sort((a, b) => b.score - a.score || a.edge.id.localeCompare(b.edge.id))[0]

  return {
    id: "dormantTie",
    kind: "dormantTie",
    state: candidate ? "action" : "clear",
    priority: candidate ? clampPriority(30 + candidate.score) : 0,
    values: {
      person: candidate?.focus?.label ?? "",
      strength: candidate?.edge.type ?? 0,
    },
    nodeIds: candidate ? [candidate.edge.source, candidate.edge.target] : [],
    edgeIds: candidate ? [candidate.edge.id] : [],
    color: ANALYSIS_COLORS.dormantTie,
  }
}
