import { toIsoDate } from "../../src/lib/date"
import { createInitialPlan } from "../../src/lib/graph/plan/schema"
import {
  createGraphData,
  GRAPH_RECOVERY_STORAGE_KEY,
  GRAPH_STORAGE_KEY,
} from "../../src/lib/graph/structure"

import type {
  GraphData,
  GraphEdge,
  GraphNode,
  GraphRuntimeNode,
} from "../../src/lib/graph/structure"

export { GRAPH_RECOVERY_STORAGE_KEY, GRAPH_STORAGE_KEY }
export type { GraphData, GraphEdge, GraphNode }

export const MALFORMED_GRAPH_STORAGE = "{not-json"

type NodeMetrics = Pick<GraphRuntimeNode, "W" | "S" | "R">

const DEFAULT_METRICS = {
  W: 0,
  S: 0,
  R: 0,
} satisfies NodeMetrics

const NEUTRAL_LEVERAGE = {
  sourceToTarget: 0,
  targetToSource: 0,
} as const

export function createNode(
  id: string,
  label: string,
  x = 0,
  y = 0,
  metrics: Partial<NodeMetrics> = {},
): GraphRuntimeNode {
  return {
    id,
    label,
    W: metrics.W ?? DEFAULT_METRICS.W,
    S: metrics.S ?? DEFAULT_METRICS.S,
    R: metrics.R ?? DEFAULT_METRICS.R,
    x,
    y,
    vx: 0,
    vy: 0,
  }
}

export function createSingleNodeGraph(label: string): GraphData {
  return createGraphData(
    3,
    [createNode("n1", "Me", -180, 0), createNode("n2", label, 180, 0)],
    [],
    createInitialPlan(),
  )
}

export function createTwoPersonGraph(sourceLabel: string, targetLabel: string): GraphData {
  return createGraphData(
    3,
    [createNode("n1", sourceLabel, -240, 0), createNode("n2", targetLabel, 240, 0)],
    [],
    createInitialPlan(),
  )
}

export function createRelationshipGraph(
  sourceLabel: string,
  targetLabel: string,
  options: { reversedStoredOrientation?: boolean; strength?: GraphEdge["type"] } = {},
): GraphData {
  const strength = options.strength ?? 3
  const edge: GraphEdge = options.reversedStoredOrientation
    ? {
        id: "e1",
        source: "n2",
        target: "n1",
        type: strength,
        leverage: { ...NEUTRAL_LEVERAGE },
      }
    : {
        id: "e1",
        source: "n1",
        target: "n2",
        type: strength,
        leverage: { ...NEUTRAL_LEVERAGE },
      }

  return {
    ...createTwoPersonGraph(sourceLabel, targetLabel),
    edges: [edge],
  }
}

export function createBalancedRelationshipGraph(): GraphData {
  return createGraphData(
    5,
    [
      createNode("n1", "Me", 0, 0),
      createNode("n2", "Strong", 260, 0, { W: 5, S: 5, R: 4 }),
      createNode("n3", "Medium", -130, 225, { W: 3, S: 3, R: 3 }),
      createNode("n4", "Weak", -130, -225, { W: 1, S: 1, R: 2 }),
    ],
    [
      {
        id: "e1",
        source: "n2",
        target: "n1",
        type: 5,
        leverage: { ...NEUTRAL_LEVERAGE },
      },
      {
        id: "e2",
        source: "n1",
        target: "n3",
        type: 3,
        leverage: { ...NEUTRAL_LEVERAGE },
      },
      {
        id: "e3",
        source: "n4",
        target: "n1",
        type: 1,
        leverage: { ...NEUTRAL_LEVERAGE },
      },
    ],
    createInitialPlan(),
  )
}

export function createAnalysisGraph(): GraphData {
  return createGraphData(
    6,
    [
      createNode("n1", "Me", 0, 0),
      {
        ...createNode("n2", "Broker", 120, 0, { W: 1, S: 1, R: 1 }),
        lastContact: toIsoDate(new Date()),
      },
      createNode("n3", "Wealth", 240, -100, { W: 5, S: 3, R: 0 }),
      createNode("n4", "Social", 240, 100, { W: 0, S: 0, R: 5 }),
      createNode("n5", "Island", -240, 0, { W: 0, S: 5, R: 0 }),
    ],
    [
      {
        id: "e1",
        source: "n1",
        target: "n2",
        type: 5,
        leverage: { sourceToTarget: -2, targetToSource: 2 },
      },
      {
        id: "e2",
        source: "n2",
        target: "n3",
        type: 2,
        leverage: { ...NEUTRAL_LEVERAGE },
      },
      {
        id: "e3",
        source: "n2",
        target: "n4",
        type: 4,
        leverage: { ...NEUTRAL_LEVERAGE },
      },
    ],
    createInitialPlan(),
  )
}

export function toEdgeStrength(value: number): GraphEdge["type"] {
  if (value < 1 || value > 5 || !Number.isInteger(value)) {
    throw new Error(`Unsupported edge strength: ${value}`)
  }

  return value as GraphEdge["type"]
}

export function getEdgesBetweenLabels(graph: GraphData, firstLabel: string, secondLabel: string) {
  const first = graph.nodes.find((node) => node.label === firstLabel)
  const second = graph.nodes.find((node) => node.label === secondLabel)
  if (!first || !second) return []

  return graph.edges.filter((edge) => {
    const endpoints = new Set([edge.source, edge.target])

    return endpoints.has(first.id) && endpoints.has(second.id)
  })
}
