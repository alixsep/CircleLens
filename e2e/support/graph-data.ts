import { addDays, toIsoDate } from "../../src/lib/date"
import { GRAPH_RECOVERY_STORAGE_KEY, GRAPH_STORAGE_KEY } from "../../src/lib/graph/persistence"
import { createInitialPlan } from "../../src/lib/graph/plan/schema"
import { createGraphData } from "../../src/lib/graph/structure"

import type {
  GraphData,
  GraphEdge,
  GraphNode,
  GraphRuntimeNode,
} from "../../src/lib/graph/structure"

export { GRAPH_RECOVERY_STORAGE_KEY, GRAPH_STORAGE_KEY }
export type { GraphData, GraphEdge, GraphNode }

export const MALFORMED_GRAPH_STORAGE = "{not-json"

function createNode(
  id: string,
  label: string,
  x: number,
  y: number,
  metrics: Partial<Pick<GraphNode, "W" | "S" | "R" | "lastContact" | "followUp">> = {},
): GraphRuntimeNode {
  return { id, label, W: 0, S: 0, R: 0, ...metrics, x, y, vx: 0, vy: 0 }
}

function createEdge(
  id: string,
  source: string,
  target: string,
  type: GraphEdge["type"],
  leverage = { sourceToTarget: 0, targetToSource: 0 },
): GraphEdge {
  return { id, source, target, type, leverage }
}

function createGraph(nodes: GraphRuntimeNode[], edges: GraphEdge[] = []) {
  return createGraphData({
    nodeIdCounter: nodes.length + 1,
    nodes,
    edges,
    plan: createInitialPlan(),
  })
}

export function createSingleNodeGraph(label: string): GraphData {
  return createGraph([createNode("n1", "Me", -180, 0), createNode("n2", label, 180, 0)])
}

export function createTwoPersonGraph(sourceLabel: string, targetLabel: string): GraphData {
  return createGraph([
    createNode("n1", sourceLabel, -240, 0),
    createNode("n2", targetLabel, 240, 0),
  ])
}

export function createRelationshipGraph(
  sourceLabel: string,
  targetLabel: string,
  { reversed = false, strength = 3 }: { reversed?: boolean; strength?: GraphEdge["type"] } = {},
): GraphData {
  return {
    ...createTwoPersonGraph(sourceLabel, targetLabel),
    edges: [
      reversed ? createEdge("e1", "n2", "n1", strength) : createEdge("e1", "n1", "n2", strength),
    ],
  }
}

export function createBalancedRelationshipGraph(): GraphData {
  return createGraph(
    [
      createNode("n1", "Me", 0, 0),
      createNode("n2", "Strong", 260, 0, { W: 5, S: 5, R: 4 }),
      createNode("n3", "Medium", -130, 225, { W: 3, S: 3, R: 3 }),
      createNode("n4", "Weak", -130, -225, { W: 1, S: 1, R: 2 }),
    ],
    [
      createEdge("e1", "n2", "n1", 5),
      createEdge("e2", "n1", "n3", 3),
      createEdge("e3", "n4", "n1", 1),
    ],
  )
}

export function createAnalysisGraph(): GraphData {
  return createGraph(
    [
      createNode("n1", "Me", 0, 0),
      createNode("n2", "Broker", 120, 0, { W: 1, S: 1, R: 1, lastContact: toIsoDate(new Date()) }),
      createNode("n3", "Wealth", 240, -100, { W: 5, S: 3 }),
      createNode("n4", "Social", 240, 100, { R: 5 }),
      createNode("n5", "Island", -240, 0, { S: 5 }),
    ],
    [
      createEdge("e1", "n1", "n2", 5, { sourceToTarget: -2, targetToSource: 2 }),
      createEdge("e2", "n2", "n3", 2),
      createEdge("e3", "n2", "n4", 4),
    ],
  )
}

export function createFollowUpGraph(label: string): GraphData {
  const today = toIsoDate(new Date())

  return createGraph(
    [
      createNode("n1", "Me", -180, 0),
      createNode("n2", label, 180, 0, { lastContact: addDays(today, -1), followUp: today }),
    ],
    [createEdge("e1", "n1", "n2", 1)],
  )
}

export function getEdgesBetweenLabels(graph: GraphData, firstLabel: string, secondLabel: string) {
  const ids = new Set(
    graph.nodes
      .filter(({ label }) => label === firstLabel || label === secondLabel)
      .map(({ id }) => id),
  )

  return graph.edges.filter(({ source, target }) => ids.has(source) && ids.has(target))
}
