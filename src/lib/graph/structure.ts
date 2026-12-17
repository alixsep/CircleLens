import { z } from "zod"

import { CONTACT_LIMITS } from "@/lib/contacts"
import { CADENCE_RANGE, getMovePeople } from "@/lib/graph/analysis/types"
import { createInitialPlan, PlanSchema } from "@/lib/graph/plan/schema"
import { TAG_LIMITS, TagSchema } from "@/lib/graph/tags"

import type { Plan } from "@/lib/graph/plan/schema"
import type { Tag } from "@/lib/graph/tags"

const GRAPH_SCHEMA_VERSION = 5
export const ME_NODE_ID = "n1"
export const NODE_METRIC_RANGE = { min: 0, max: 5 } as const
export const LEVERAGE_RANGE = { min: -2, max: 2 } as const
export const NODE_NOTE_LENGTH = 2000
export const GRAPH_SIZE_LIMITS = { nodes: 2000, edges: 20000 } as const
const NEUTRAL_LEVERAGE = { sourceToTarget: 0, targetToSource: 0 } as const

const finiteNumber = z.number().finite()
const boundedInteger = ({ min, max }: { min: number; max: number }) =>
  z.number().int().min(min).max(max)
const metric = boundedInteger(NODE_METRIC_RANGE)
const leverage = boundedInteger(LEVERAGE_RANGE)
const details = (length: number) =>
  z.array(z.string().min(1).max(length)).max(CONTACT_LIMITS.details).optional()

const NodeV3Schema = z.object({
  id: z.string().min(1),
  label: z.string(),
  W: metric,
  S: metric,
  R: metric,
  lastContact: z.iso.date().optional(),
  note: z.string().max(NODE_NOTE_LENGTH).optional(),
})

const NodeV4Schema = NodeV3Schema.extend({
  cadence: boundedInteger(CADENCE_RANGE).optional(),
  phones: details(CONTACT_LIMITS.phone),
  emails: details(CONTACT_LIMITS.email),
})

export const NodeSchema = NodeV4Schema.extend({
  handles: details(CONTACT_LIMITS.handle),
  tags: z.array(z.string().min(1)).max(TAG_LIMITS.perPerson).optional(),
  followUp: z.iso.date().optional(),
})

const NodeLayoutSchema = z.object({
  nodeId: z.string().min(1),
  x: finiteNumber,
  y: finiteNumber,
  vx: finiteNumber,
  vy: finiteNumber,
})

export const EdgeLeverageSchema = z.object({ sourceToTarget: leverage, targetToSource: leverage })

export const EdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  type: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  leverage: EdgeLeverageSchema,
})

const GraphV2Schema = z.object({
  schemaVersion: z.literal(2),
  nodeIdCounter: z.number().int().nonnegative(),
  nodes: z.array(NodeV3Schema).max(GRAPH_SIZE_LIMITS.nodes),
  edges: z.array(EdgeSchema).max(GRAPH_SIZE_LIMITS.edges),
  layout: z.object({ nodes: z.array(NodeLayoutSchema).max(GRAPH_SIZE_LIMITS.nodes) }),
})

const GraphV3Schema = GraphV2Schema.extend({ schemaVersion: z.literal(3), plan: PlanSchema })

const GraphV4Schema = GraphV3Schema.extend({
  schemaVersion: z.literal(4),
  nodes: z.array(NodeV4Schema).max(GRAPH_SIZE_LIMITS.nodes),
})

const GraphSchema = GraphV4Schema.extend({
  schemaVersion: z.literal(GRAPH_SCHEMA_VERSION),
  nodes: z.array(NodeSchema).max(GRAPH_SIZE_LIMITS.nodes),
  tags: z.array(TagSchema).max(TAG_LIMITS.tags),
}).superRefine(({ nodes, edges, layout, plan, tags }, ctx) => {
  const fail = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: "custom", path, message })
  const nodeIds = new Set(nodes.map((node) => node.id))
  const layoutIds = new Set(layout.nodes.map((node) => node.nodeId))
  const edgeIds = new Set(edges.map((edge) => edge.id))
  const edgeKeys = new Set(edges.map((edge) => getUndirectedEdgeKey(edge.source, edge.target)))
  const tagIds = new Set(tags.map((tag) => tag.id))

  if (nodeIds.size < nodes.length) fail(["nodes"], "Duplicate node id")
  if (layoutIds.size < layout.nodes.length) fail(["layout", "nodes"], "Duplicate node layout")
  if (edgeIds.size < edges.length) fail(["edges"], "Duplicate edge id")
  if (edgeKeys.size < edges.length) fail(["edges"], "Duplicate undirected connection")
  if (!nodeIds.has(ME_NODE_ID)) fail(["nodes"], "The protected self node is required")
  if (tagIds.size < tags.length) fail(["tags"], "Duplicate tag id")

  nodes.forEach(({ id, tags: personTags = [] }, index) => {
    if (!layoutIds.has(id)) fail(["nodes", index, "id"], "Missing node layout")
    if (
      new Set(personTags).size < personTags.length ||
      !personTags.every((tag) => tagIds.has(tag))
    ) {
      fail(["nodes", index, "tags"], "Unknown or repeated tag")
    }
  })
  layout.nodes.forEach(({ nodeId }, index) => {
    if (!nodeIds.has(nodeId)) fail(["layout", "nodes", index, "nodeId"], "Unknown layout node")
  })
  edges.forEach(({ source, target }, index) => {
    if (source === target) fail(["edges", index], "Self-connections are not supported")
    if (!nodeIds.has(source) || !nodeIds.has(target)) fail(["edges", index], "Unknown node")
  })
  plan.week?.moves.forEach((move, index) => {
    if (!getMovePeople(move).every((id) => nodeIds.has(id))) {
      fail(["plan", "week", "moves", index], "Unknown person in weekly move")
    }
  })
  plan.week?.skipped.forEach((id, index) => {
    if (!nodeIds.has(id)) fail(["plan", "week", "skipped", index], "Unknown skipped person")
  })
  Object.keys(plan.replies).forEach((id) => {
    if (!nodeIds.has(id)) fail(["plan", "replies", id], "Unknown person in replies")
  })

  const { focus } = plan
  if (
    focus &&
    "personId" in focus &&
    (focus.personId === ME_NODE_ID || !nodeIds.has(focus.personId))
  ) {
    fail(["plan", "focus", "personId"], "Unknown focus person")
  }
  if (focus && "tagId" in focus && !tagIds.has(focus.tagId)) {
    fail(["plan", "focus", "tagId"], "Unknown focus tag")
  }
})

export type GraphNode = z.infer<typeof NodeSchema>
export type GraphEdge = z.infer<typeof EdgeSchema>
export type GraphData = z.infer<typeof GraphSchema>
export type EdgeLeverageDirection = keyof GraphEdge["leverage"]
export type GraphRuntimeNode = GraphNode & { x: number; y: number; vx: number; vy: number }

function getUndirectedEdgeKey(source: string, target: string) {
  return source < target ? `${source}:${target}` : `${target}:${source}`
}

export function edgeConnectsNodes(edge: GraphEdge, source: string, target: string) {
  return getUndirectedEdgeKey(edge.source, edge.target) === getUndirectedEdgeKey(source, target)
}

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
  const highest = Math.max(0, ...edges.map(({ id }) => Number(/^e(\d+)$/.exec(id)?.[1] ?? 0)))

  return { id: `e${highest + 1}`, source, target, type, leverage: { ...NEUTRAL_LEVERAGE } }
}

export function toDomainNode({
  id,
  label,
  W,
  S,
  R,
  lastContact,
  note,
  cadence,
  phones,
  emails,
  handles,
  tags,
  followUp,
}: GraphNode): GraphNode {
  return { id, label, W, S, R, lastContact, note, cadence, phones, emails, handles, tags, followUp }
}

export function createNodeIds(nodes: { id: string }[], nodeIdCounter: number, count: number) {
  const taken = new Set(nodes.map((node) => node.id))
  const ids: string[] = []
  let counter = Math.max(1, nodeIdCounter)

  while (ids.length < count) {
    if (!taken.has(`n${counter}`)) ids.push(`n${counter}`)
    counter += 1
  }

  return { ids, nodeIdCounter: counter }
}

export function hydrateRuntimeNodes({ nodes, layout }: GraphData): GraphRuntimeNode[] {
  const layoutById = new Map(layout.nodes.map((node) => [node.nodeId, node]))

  return nodes.map((node) => {
    const { x, y, vx, vy } = layoutById.get(node.id)!
    return { ...node, x, y, vx, vy }
  })
}

export type Network = {
  nodeIdCounter: number
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  plan: Plan
  tags: Tag[]
}

export function createGraphData({
  nodeIdCounter,
  nodes,
  edges,
  plan,
  tags = [],
}: Omit<Network, "tags"> & Partial<Pick<Network, "tags">>): GraphData {
  return {
    schemaVersion: GRAPH_SCHEMA_VERSION,
    nodeIdCounter,
    nodes: nodes.map(toDomainNode),
    edges,
    layout: { nodes: nodes.map(({ id, x, y, vx, vy }) => ({ nodeId: id, x, y, vx, vy })) },
    plan,
    tags,
  }
}

const GraphV1Schema = z.object({
  nodeIdCounter: z.number().int().nonnegative(),
  nodes: z
    .array(
      NodeV3Schema.extend({
        L: leverage,
        x: finiteNumber,
        y: finiteNumber,
        vx: finiteNumber,
        vy: finiteNumber,
      }),
    )
    .max(GRAPH_SIZE_LIMITS.nodes),
  edges: z.array(EdgeSchema.omit({ leverage: true })).max(GRAPH_SIZE_LIMITS.edges),
})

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
    edges: graph.edges.map((edge) => ({ ...edge, leverage: { ...NEUTRAL_LEVERAGE } })),
    layout: { nodes: graph.nodes.map(({ id, x, y, vx, vy }) => ({ nodeId: id, x, y, vx, vy })) },
  })),
  migrateFrom(GraphV2Schema, (graph): z.input<typeof GraphV3Schema> => ({
    ...graph,
    schemaVersion: 3,
    plan: createInitialPlan(),
  })),
  migrateFrom(GraphV3Schema, (graph): z.input<typeof GraphV4Schema> => ({
    ...graph,
    schemaVersion: 4,
  })),
  migrateFrom(GraphV4Schema, (graph): z.input<typeof GraphSchema> => ({
    ...graph,
    schemaVersion: 5,
    tags: [],
  })),
]

export function parseGraphData(value: unknown): GraphData | null {
  const migrated = MIGRATIONS.reduce((data, migrate) => migrate(data), value)
  const validated = GraphSchema.safeParse(migrated)

  return validated.success ? validated.data : null
}

export function createInitialGraph(labels: { me: string; targetA: string; targetB: string }) {
  const people = [
    { id: ME_NODE_ID, label: labels.me, W: 3, S: 3, R: 3, x: 0, y: 0 },
    { id: "n2", label: labels.targetA, W: 5, S: 4, R: 1, x: 100, y: 100 },
    { id: "n3", label: labels.targetB, W: 1, S: 2, R: 5, x: -100, y: 150 },
  ]
  const edges: GraphEdge[] = [
    { id: "e1", source: ME_NODE_ID, target: "n2", type: 4, leverage: { ...NEUTRAL_LEVERAGE } },
    { id: "e2", source: ME_NODE_ID, target: "n3", type: 2, leverage: { ...NEUTRAL_LEVERAGE } },
  ]

  return createGraphData({
    nodeIdCounter: people.length + 1,
    nodes: people.map((person) => ({ ...person, vx: 0, vy: 0 })),
    edges,
    plan: createInitialPlan(),
  })
}
