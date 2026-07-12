import { createAnalysisContext } from "./context"
import { analyzeGoalFit, analyzeWarmPath } from "./goal-lenses"
import { analyzeBridgeRisk, analyzeCoverage } from "./network-lenses"
import { analyzeDormantTie, analyzeReciprocityGap } from "./relationship-lenses"

import type { AnalysisRecommendation, AnalysisWeights } from "./types"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

export * from "./types"

/**
 * Produces six deterministic, explainable recommendations from the local graph.
 *
 * @remarks
 * The goal-fit recommendation ranks people using their W/R/S estimates against
 * the user's stated priorities; the other lenses also use graph topology and
 * relationship data.
 */
export function analyzeGraph(
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[],
  weights: AnalysisWeights,
): AnalysisRecommendation[] {
  const context = createAnalysisContext(nodes, edges, weights)

  return [
    analyzeGoalFit(context),
    analyzeWarmPath(context),
    analyzeBridgeRisk(context),
    analyzeReciprocityGap(context),
    analyzeDormantTie(context),
    analyzeCoverage(context),
  ]
}
