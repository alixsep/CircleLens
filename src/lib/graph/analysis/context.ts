import { ME_NODE_ID } from "@/lib/graph/structure"

import { DEFAULT_ANALYSIS_WEIGHTS } from "./types"

import type { AnalysisWeights } from "./types"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

export type AdjacencyItem = { nodeId: string; edge: GraphEdge }

export type ShortestPaths = {
  distance: Map<string, number>
  previous: Map<string, { nodeId: string; edgeId: string }>
}

export type AnalysisContext = {
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  weights: AnalysisWeights
  nodeById: Map<string, GraphRuntimeNode>
  adjacency: Map<string, AdjacencyItem[]>
  people: GraphRuntimeNode[]
  selfNode?: GraphRuntimeNode
  shortestFromSelf: ShortestPaths
}

export function normalizeWeights(weights: AnalysisWeights): AnalysisWeights {
  const positive = {
    wealth: Math.max(0, weights.wealth),
    social: Math.max(0, weights.social),
    status: Math.max(0, weights.status),
  }
  const sum = positive.wealth + positive.social + positive.status

  if (sum <= 0) return DEFAULT_ANALYSIS_WEIGHTS

  return {
    wealth: positive.wealth / sum,
    social: positive.social / sum,
    status: positive.status / sum,
  }
}

export function getGoalFit(node: GraphRuntimeNode, weights: AnalysisWeights) {
  return (
    (node.W / 5) * weights.wealth + (node.R / 5) * weights.social + (node.S / 5) * weights.status
  )
}

function createAdjacency(nodes: GraphRuntimeNode[], edges: GraphEdge[]) {
  const adjacency = new Map(nodes.map((node) => [node.id, [] as AdjacencyItem[]]))

  for (const edge of edges) {
    adjacency.get(edge.source)?.push({ nodeId: edge.target, edge })
    adjacency.get(edge.target)?.push({ nodeId: edge.source, edge })
  }

  return adjacency
}

function getShortestPaths(startId: string, adjacency: Map<string, AdjacencyItem[]>): ShortestPaths {
  const distance = new Map<string, number>([[startId, 0]])
  const previous = new Map<string, { nodeId: string; edgeId: string }>()
  const queue = [startId]

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) break

    for (const item of adjacency.get(current) ?? []) {
      if (distance.has(item.nodeId)) continue

      distance.set(item.nodeId, (distance.get(current) ?? 0) + 1)
      previous.set(item.nodeId, { nodeId: current, edgeId: item.edge.id })
      queue.push(item.nodeId)
    }
  }

  return { distance, previous }
}

export function createAnalysisContext(
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[],
  requestedWeights: AnalysisWeights,
): AnalysisContext {
  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  const adjacency = createAdjacency(nodes, edges)

  return {
    nodes,
    edges,
    weights: normalizeWeights(requestedWeights),
    nodeById,
    adjacency,
    people: nodes.filter((node) => node.id !== ME_NODE_ID),
    selfNode: nodeById.get(ME_NODE_ID),
    shortestFromSelf: getShortestPaths(ME_NODE_ID, adjacency),
  }
}

export function resolvePath(
  startId: string,
  targetId: string,
  previous: ShortestPaths["previous"],
) {
  const nodeIds = [targetId]
  const edgeIds: string[] = []
  let current = targetId

  while (current !== startId) {
    const step = previous.get(current)
    if (!step) return { nodeIds: [] as string[], edgeIds: [] as string[] }

    edgeIds.unshift(step.edgeId)
    nodeIds.unshift(step.nodeId)
    current = step.nodeId
  }

  return { nodeIds, edgeIds }
}

export function getDirectedLeverage(edge: GraphEdge, sourceId: string) {
  return edge.source === sourceId ? edge.leverage.sourceToTarget : edge.leverage.targetToSource
}

export function getComponents(context: AnalysisContext) {
  const unseen = new Set(context.nodes.map((node) => node.id))
  const components: string[][] = []

  while (unseen.size > 0) {
    const first = unseen.values().next().value as string
    const component: string[] = []
    const queue = [first]
    unseen.delete(first)

    while (queue.length > 0) {
      const current = queue.shift()
      if (!current) break
      component.push(current)

      for (const neighbor of context.adjacency.get(current) ?? []) {
        if (!unseen.delete(neighbor.nodeId)) continue
        queue.push(neighbor.nodeId)
      }
    }

    components.push(component)
  }

  return components
}

export function clampPriority(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)))
}
