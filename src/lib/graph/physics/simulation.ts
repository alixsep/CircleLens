import { PHYSICS_CONFIG } from "./config"
import { applyAttraction, applyRepulsion } from "./forces"
import { integrateNode } from "./integration"
import { buildSpatialGrid } from "./spatial-grid"

import type { NodeLookups } from "./node-lookups"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

/**
 * Advances the force-directed graph by one fixed simulation step.
 *
 * @remarks
 * The simulation mutates the provided node objects in place. The canvas loop
 * may run this step multiple times in one animation frame without allocating a
 * fresh graph for each step.
 */
export function updatePhysics(
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[],
  draggedNodeId: string | null,
  lookups: NodeLookups,
) {
  const { nodeMap, nodeIndex } = lookups
  const grid = buildSpatialGrid(nodes)

  applyRepulsion(nodes, grid, nodeIndex)
  applyAttraction(edges, nodeMap)

  for (const node of nodes) {
    integrateNode(node, draggedNodeId)
  }

  return nodes.some((node) => Math.hypot(node.vx, node.vy) >= PHYSICS_CONFIG.SLEEP_SPEED)
}
