import { ME_NODE_ID } from "@/lib/graph/structure"

import { clampPriority, getComponents, getGoalFit } from "./context"
import { ANALYSIS_COLORS } from "./types"

import type { AdjacencyItem, AnalysisContext } from "./context"
import type { AnalysisRecommendation } from "./types"

export function analyzeBridgeRisk(context: AnalysisContext): AnalysisRecommendation {
  const edgeKeys = new Set(context.edges.map((edge) => [edge.source, edge.target].sort().join(":")))
  const candidates = context.nodes
    .map((node) => {
      const neighbors = context.adjacency.get(node.id) ?? []
      const openPairs: Array<[AdjacencyItem, AdjacencyItem]> = []

      for (let first = 0; first < neighbors.length; first += 1) {
        for (let second = first + 1; second < neighbors.length; second += 1) {
          const pairKey = [neighbors[first].nodeId, neighbors[second].nodeId].sort().join(":")
          if (!edgeKeys.has(pairKey)) openPairs.push([neighbors[first], neighbors[second]])
        }
      }

      return { node, neighbors, openPairs }
    })
    .sort(
      (a, b) =>
        b.openPairs.length - a.openPairs.length ||
        b.neighbors.length - a.neighbors.length ||
        a.node.label.localeCompare(b.node.label),
    )
  const broker = candidates[0]
  const pair = broker?.openPairs[0]

  return {
    id: "bridgeRisk",
    kind: "bridgeRisk",
    state: pair ? "action" : "clear",
    priority: pair
      ? clampPriority(45 + broker.openPairs.length * 12 + broker.neighbors.length * 3)
      : 0,
    values: {
      person: broker?.node.label ?? "",
      first: pair ? (context.nodeById.get(pair[0].nodeId)?.label ?? "") : "",
      second: pair ? (context.nodeById.get(pair[1].nodeId)?.label ?? "") : "",
    },
    nodeIds: pair
      ? [pair[0].nodeId, broker.node.id, pair[1].nodeId]
      : broker?.node
        ? [broker.node.id]
        : [],
    edgeIds: pair ? [pair[0].edge.id, pair[1].edge.id] : [],
    color: ANALYSIS_COLORS.bridgeRisk,
  }
}

export function analyzeCoverage(context: AnalysisContext): AnalysisRecommendation {
  const components = getComponents(context)
  const selfComponent = components.find((component) => component.includes(ME_NODE_ID)) ?? []
  const outsideSelf = context.people
    .filter((node) => !selfComponent.includes(node.id))
    .sort(
      (a, b) =>
        getGoalFit(b, context.weights) - getGoalFit(a, context.weights) ||
        a.label.localeCompare(b.label),
    )[0]

  return {
    id: "coverage",
    kind: "coverage",
    state: outsideSelf ? "action" : "clear",
    priority: outsideSelf
      ? clampPriority(
          45 + getGoalFit(outsideSelf, context.weights) * 45 + Math.min(10, components.length * 2),
        )
      : 0,
    values: {
      person: outsideSelf?.label ?? "",
      components: components.length,
    },
    nodeIds: outsideSelf ? [outsideSelf.id] : [],
    edgeIds: [],
    color: ANALYSIS_COLORS.coverage,
  }
}
