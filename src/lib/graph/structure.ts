import { z } from "zod"

import { getMovePeople } from "@/lib/graph/analysis/types"
import { createInitialPlan, PlanSchema } from "@/lib/graph/plan/schema"

import type { Plan } from "@/lib/graph/plan/schema"

export const GRAPH_SCHEMA_VERSION = 3 as const

export const NODE_METRIC_RANGES = {
  W: { min: 0, max: 5 },
  S: { min: 0, max: 5 },
  R: { min: 0, max: 5 },
} as const

export const LEVERAGE_RANGE = { min: -2, max: 2 } as const
export const GRAPH_SIZE_LIMITS = { nodes: 2000, edges: 20000 } as const
export const NODE_NOTE_LENGTH = 2000

const finiteNumber = z.number().finite()
const boundedInteger = (min: number, max: number) => z.number().int().min(min).max(max)

/** Domain data describing one person independently of canvas layout. */
export const NodeSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  W: boundedInteger(NODE_METRIC_RANGES.W.min, NODE_METRIC_RANGES.W.max),
  S: boundedInteger(NODE_METRIC_RANGES.S.min, NODE_METRIC_RANGES.S.max),
  R: boundedInteger(NODE_METRIC_RANGES.R.min, NODE_METRIC_RANGES.R.max),
  lastContact: z.iso.date().optional(),
  note: z.string().max(NODE_NOTE_LENGTH).optional(),
})

/** Mutable force-layout state stored separately from person attributes. */
export const NodeLayoutSchema = z.object({
  nodeId: z.string().min(1),
  x: finiteNumber,
  y: finiteNumber,
  vx: finiteNumber,
  vy: finiteNumber,
})

export const EdgeLeverageSchema = z.object({
  sourceToTarget: boundedInteger(LEVERAGE_RANGE.min, LEVERAGE_RANGE.max),
  targetToSource: boundedInteger(LEVERAGE_RANGE.min, LEVERAGE_RANGE.max),
})

/** A symmetric relationship with independent leverage in each direction. */
export const EdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  type: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  leverage: EdgeLeverageSchema,
})

export const ME_NODE_ID = "n1"

const GraphContentSchema = z.object({
  nodeIdCounter: z.number().int().nonnegative(),
  nodes: z.array(NodeSchema).max(GRAPH_SIZE_LIMITS.nodes),
  edges: z.array(EdgeSchema).max(GRAPH_SIZE_LIMITS.edges),
  layout: z.object({
    nodes: z.array(NodeLayoutSchema).max(GRAPH_SIZE_LIMITS.nodes),
  }),
})

export const GraphSchema = GraphContentSchema.extend({
  schemaVersion: z.literal(GRAPH_SCHEMA_VERSION),
  plan: PlanSchema,
}).superRefine((graph, ctx) => {
  const nodeIds = new Set<string>()
  const edgeIds = new Set<string>()
  const edgeKeys = new Set<string>()
  const layoutNodeIds = new Set<string>()

  graph.nodes.forEach((node, index) => {
    if (nodeIds.has(node.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["nodes", index, "id"],
        message: "Duplicate node id",
      })
    }

    nodeIds.add(node.id)
  })

  if (!nodeIds.has(ME_NODE_ID)) {
    ctx.addIssue({
      code: "custom",
      path: ["nodes"],
      message: "The protected self node is required",
    })
  }

  graph.layout.nodes.forEach((layoutNode, index) => {
    if (layoutNodeIds.has(layoutNode.nodeId)) {
      ctx.addIssue({
        code: "custom",
        path: ["layout", "nodes", index, "nodeId"],
        message: "Duplicate node layout",
      })
    }

    if (!nodeIds.has(layoutNode.nodeId)) {
      ctx.addIssue({
        code: "custom",
        path: ["layout", "nodes", index, "nodeId"],
        message: "Unknown layout node",
      })
    }

    layoutNodeIds.add(layoutNode.nodeId)
  })

  graph.nodes.forEach((node, index) => {
    if (!layoutNodeIds.has(node.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["nodes", index, "id"],
        message: "Missing node layout",
      })
    }
  })

  graph.edges.forEach((edge, index) => {
    if (edgeIds.has(edge.id)) {
      ctx.addIssue({
        code: "custom",
        path: ["edges", index, "id"],
        message: "Duplicate edge id",
      })
    }

    edgeIds.add(edge.id)

    if (edge.source === edge.target) {
      ctx.addIssue({
        code: "custom",
        path: ["edges", index],
        message: "Self-connections are not supported",
      })
    }

    if (!nodeIds.has(edge.source)) {
      ctx.addIssue({
        code: "custom",
        path: ["edges", index, "source"],
        message: "Unknown source node",
      })
    }

    if (!nodeIds.has(edge.target)) {
      ctx.addIssue({
        code: "custom",
        path: ["edges", index, "target"],
        message: "Unknown target node",
      })
    }

    const edgeKey = getUndirectedEdgeKey(edge.source, edge.target)
    if (edgeKeys.has(edgeKey)) {
      ctx.addIssue({
        code: "custom",
        path: ["edges", index],
        message: "Duplicate undirected connection",
      })
    }

    edgeKeys.add(edgeKey)
  })

  graph.plan.week?.moves.forEach((move, index) => {
    if (getMovePeople(move).every((id) => nodeIds.has(id))) return

    ctx.addIssue({
      code: "custom",
      path: ["plan", "week", "moves", index],
      message: "Unknown person in weekly move",
    })
  })

  graph.plan.week?.skipped.forEach((personId, index) => {
    if (nodeIds.has(personId)) return

    ctx.addIssue({
      code: "custom",
      path: ["plan", "week", "skipped", index],
      message: "Unknown skipped person",
    })
  })

  const focusId = graph.plan.focus?.personId
  if (focusId && (focusId === ME_NODE_ID || !nodeIds.has(focusId))) {
    ctx.addIssue({
      code: "custom",
      path: ["plan", "focus", "personId"],
      message: "Unknown focus person",
    })
  }

  Object.keys(graph.plan.replies).forEach((personId) => {
    if (nodeIds.has(personId)) return

    ctx.addIssue({
      code: "custom",
      path: ["plan", "replies", personId],
      message: "Unknown person in replies",
    })
  })
})

export type GraphNode = z.infer<typeof NodeSchema>
export type GraphNodeLayout = z.infer<typeof NodeLayoutSchema>
export type GraphEdge = z.infer<typeof EdgeSchema>
export type GraphData = z.infer<typeof GraphSchema>
export type EdgeLeverageDirection = keyof GraphEdge["leverage"]

/** Runtime canvas node composed from domain and layout data. */
export type GraphRuntimeNode = GraphNode & Omit<GraphNodeLayout, "nodeId">

export interface Camera {
  x: number
  y: number
  zoom: number
}

export const HIT_RADIUS = 35
export const DEFAULT_CAMERA = { x: 0, y: 0, zoom: 1 } satisfies Camera
const INITIAL_TARGET_A_NODE_ID = "n2"
const INITIAL_TARGET_B_NODE_ID = "n3"
const INITIAL_TARGET_A_EDGE_ID = "e1"
const INITIAL_TARGET_B_EDGE_ID = "e2"
export const INITIAL_NODE_IDS = [
  ME_NODE_ID,
  INITIAL_TARGET_A_NODE_ID,
  INITIAL_TARGET_B_NODE_ID,
] as const

export const INITIAL_NODE_ID_COUNTER = getNextInitialNodeIdCounter(INITIAL_NODE_IDS)
export const GRAPH_EXPORT_FILE_NAME = "network_graph.json"
export const GRAPH_STORAGE_KEY = "network_graph_state_v2"
export const GRAPH_BACKUP_STORAGE_KEY = "network_graph_backup_v2"
export const GRAPH_RECOVERY_STORAGE_KEY = "network_graph_recovery_v2"
export const LEGACY_GRAPH_STORAGE_KEY = "network_graph_state_v1"

type InitialGraphLabels = {
  me: string
  targetA: string
  targetB: string
}

const DEFAULT_EDGE_LEVERAGE = {
  sourceToTarget: 0,
  targetToSource: 0,
} as const satisfies GraphEdge["leverage"]

const NodeV1Schema = NodeSchema.extend({
  L: boundedInteger(LEVERAGE_RANGE.min, LEVERAGE_RANGE.max),
  x: finiteNumber,
  y: finiteNumber,
  vx: finiteNumber,
  vy: finiteNumber,
})

const GraphV1Schema = z.object({
  nodeIdCounter: z.number().int().nonnegative(),
  nodes: z.array(NodeV1Schema).max(GRAPH_SIZE_LIMITS.nodes),
  edges: z.array(EdgeSchema.omit({ leverage: true })).max(GRAPH_SIZE_LIMITS.edges),
})

const GraphV2Schema = GraphContentSchema.extend({ schemaVersion: z.literal(2) })

function getNextInitialNodeIdCounter(nodeIds: readonly string[]) {
  return (
    Math.max(
      0,
      ...nodeIds.map((nodeId) => {
        const match = /^n(\d+)$/.exec(nodeId)

        return match ? Number(match[1]) : 0
      }),
    ) + 1
  )
}

/** Creates a stable key for an undirected connection between two node ids. */
export function getUndirectedEdgeKey(source: string, target: string) {
  return source < target ? `${source}:${target}` : `${target}:${source}`
}

/** Returns whether an edge connects two nodes regardless of stored orientation. */
export function edgeConnectsNodes(edge: GraphEdge, source: string, target: string) {
  return getUndirectedEdgeKey(edge.source, edge.target) === getUndirectedEdgeKey(source, target)
}

/** Resolves the node id on the other side of an undirected edge. */
export function getOppositeNodeId(edge: GraphEdge, nodeId: string) {
  if (edge.source === nodeId) return edge.target
  if (edge.target === nodeId) return edge.source

  return null
}

export function createEdge(
  edges: GraphEdge[],
  source: string,
  target: string,
  type: GraphEdge["type"] = 3,
): GraphEdge {
  const usedIds = new Set(edges.map((edge) => edge.id))
  const highestId = edges.reduce((highest, edge) => {
    const match = /^e(\d+)$/.exec(edge.id)

    return match ? Math.max(highest, Number(match[1])) : highest
  }, 0)
  let idNumber = highestId + 1

  while (usedIds.has(`e${idNumber}`)) idNumber += 1

  return { id: `e${idNumber}`, source, target, type, leverage: { ...DEFAULT_EDGE_LEVERAGE } }
}

export function toDomainNode({ id, label, W, S, R, lastContact, note }: GraphNode): GraphNode {
  return { id, label, W, S, R, lastContact, note }
}

/** Combines validated domain nodes with their mutable canvas layout. */
export function hydrateRuntimeNodes(graph: GraphData): GraphRuntimeNode[] {
  const layoutByNodeId = new Map(
    graph.layout.nodes.map((layoutNode) => [layoutNode.nodeId, layoutNode]),
  )

  return graph.nodes.map((node) => {
    const layout = layoutByNodeId.get(node.id)
    if (!layout) throw new Error(`Missing layout for node ${node.id}`)

    return {
      ...node,
      x: layout.x,
      y: layout.y,
      vx: layout.vx,
      vy: layout.vy,
    }
  })
}

/** Splits runtime nodes into the versioned domain and layout persistence shape. */
export function createGraphData(
  nodeIdCounter: number,
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[],
  plan: Plan,
): GraphData {
  return {
    schemaVersion: GRAPH_SCHEMA_VERSION,
    nodeIdCounter,
    nodes: nodes.map(toDomainNode),
    edges,
    layout: {
      nodes: nodes.map(({ id, x, y, vx, vy }) => ({ nodeId: id, x, y, vx, vy })),
    },
    plan,
  }
}

const migrateFrom =
  <T>(schema: z.ZodType<T>, migrate: (graph: T) => unknown) =>
  (value: unknown) => {
    const parsed = schema.safeParse(value)
    return parsed.success ? migrate(parsed.data) : value
  }

const MIGRATIONS = [
  migrateFrom(GraphV1Schema, (graph): z.input<typeof GraphV2Schema> => ({
    schemaVersion: 2,
    nodeIdCounter: graph.nodeIdCounter,
    nodes: graph.nodes.map(({ id, label, W, S, R }) => ({ id, label, W, S, R })),
    edges: graph.edges.map((edge) => ({ ...edge, leverage: { ...DEFAULT_EDGE_LEVERAGE } })),
    layout: { nodes: graph.nodes.map(({ id, x, y, vx, vy }) => ({ nodeId: id, x, y, vx, vy })) },
  })),
  migrateFrom(GraphV2Schema, (graph): z.input<typeof GraphSchema> => ({
    ...graph,
    schemaVersion: 3,
    plan: createInitialPlan(),
  })),
]

export function parseGraphData(value: unknown): GraphData | null {
  const migrated = MIGRATIONS.reduce((data, migrate) => migrate(data), value)
  const validated = GraphSchema.safeParse(migrated)

  return validated.success ? validated.data : null
}

/** Builds the localized starter graph shown when the user has no saved graph. */
export function createInitialGraph(labels: InitialGraphLabels): GraphData {
  const nodes: GraphNode[] = [
    { id: ME_NODE_ID, label: labels.me, W: 3, S: 3, R: 3 },
    { id: INITIAL_TARGET_A_NODE_ID, label: labels.targetA, W: 5, S: 4, R: 1 },
    { id: INITIAL_TARGET_B_NODE_ID, label: labels.targetB, W: 1, S: 2, R: 5 },
  ]

  const edges: GraphEdge[] = [
    {
      id: INITIAL_TARGET_A_EDGE_ID,
      source: ME_NODE_ID,
      target: INITIAL_TARGET_A_NODE_ID,
      type: 4,
      leverage: { ...DEFAULT_EDGE_LEVERAGE },
    },
    {
      id: INITIAL_TARGET_B_EDGE_ID,
      source: ME_NODE_ID,
      target: INITIAL_TARGET_B_NODE_ID,
      type: 2,
      leverage: { ...DEFAULT_EDGE_LEVERAGE },
    },
  ]

  return {
    schemaVersion: GRAPH_SCHEMA_VERSION,
    nodeIdCounter: INITIAL_NODE_ID_COUNTER,
    nodes,
    edges,
    layout: {
      nodes: [
        { nodeId: ME_NODE_ID, x: 0, y: 0, vx: 0, vy: 0 },
        { nodeId: INITIAL_TARGET_A_NODE_ID, x: 100, y: 100, vx: 0, vy: 0 },
        { nodeId: INITIAL_TARGET_B_NODE_ID, x: -100, y: 150, vx: 0, vy: 0 },
      ],
    },
    plan: createInitialPlan(),
  }
}
