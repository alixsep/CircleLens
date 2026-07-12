import { PHYSICS_CONFIG } from "@/lib/graph/physics/config"

import { getSafeDisplacement, getSafeDistanceSquared } from "./distance"
import { getGridCoordinate, getGridKey } from "./spatial-grid"

import type { SpatialGrid } from "./spatial-grid"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

/**
 * Applies pairwise repulsion to nearby nodes using a spatial grid to avoid
 * comparing every node against every other node.
 *
 * @remarks
 * Node velocities are mutated in place. Only nodes in neighboring grid cells
 * can repel each other, which keeps the per-frame cost bounded for larger
 * graphs.
 */
export function applyRepulsion(
  nodes: GraphRuntimeNode[],
  grid: SpatialGrid,
  nodeIndex: Map<string, number>,
) {
  const interactionRadiusSq = PHYSICS_CONFIG.CELL_SIZE * PHYSICS_CONFIG.CELL_SIZE

  for (let i = 0; i < nodes.length; i++) {
    const n1 = nodes[i]
    const gx = getGridCoordinate(n1.x)
    const gy = getGridCoordinate(n1.y)

    for (
      let ddx = -PHYSICS_CONFIG.NEIGHBOR_CELL_RADIUS;
      ddx <= PHYSICS_CONFIG.NEIGHBOR_CELL_RADIUS;
      ddx++
    ) {
      for (
        let ddy = -PHYSICS_CONFIG.NEIGHBOR_CELL_RADIUS;
        ddy <= PHYSICS_CONFIG.NEIGHBOR_CELL_RADIUS;
        ddy++
      ) {
        const key = getGridKey(gx + ddx, gy + ddy)
        const cell = grid.get(key)

        if (!cell) continue

        for (const n2 of cell) {
          const j = nodeIndex.get(n2.id)

          if (j === undefined || j <= i) continue

          const displacement = getSafeDisplacement(n1.x - n2.x, n1.y - n2.y, `${n1.id}:${n2.id}`)
          const { dx, dy } = displacement
          const distSq = getSafeDistanceSquared(dx, dy)

          if (distSq > interactionRadiusSq) continue

          const dist = Math.sqrt(distSq)
          const force = PHYSICS_CONFIG.K_REPULSION / distSq

          const fx = (dx / dist) * force
          const fy = (dy / dist) * force

          n1.vx += fx
          n1.vy += fy
          n2.vx -= fx
          n2.vy -= fy
        }
      }
    }
  }
}

/**
 * Pulls connected nodes toward the configured spring length.
 *
 * @remarks
 * Edge `type` is treated as relationship strength: higher values apply a
 * stronger spring. Missing source or target nodes are ignored so partially
 * invalid imported graphs do not break the render loop.
 */
export function applyAttraction(edges: GraphEdge[], nodeMap: Map<string, GraphRuntimeNode>) {
  for (const edge of edges) {
    const sourceNode = nodeMap.get(edge.source)
    const targetNode = nodeMap.get(edge.target)

    if (!sourceNode || !targetNode) continue

    const displacement = getSafeDisplacement(
      targetNode.x - sourceNode.x,
      targetNode.y - sourceNode.y,
      edge.id,
    )
    const { dx, dy } = displacement
    const distSq = getSafeDistanceSquared(dx, dy)
    const dist = Math.sqrt(distSq)

    const springDisplacement = dist - PHYSICS_CONFIG.SPRING_LENGTH
    const edgeStrength = edge.type * PHYSICS_CONFIG.EDGE_WEIGHT_SCALE
    const force = springDisplacement * PHYSICS_CONFIG.K_SPRING * edgeStrength

    const fx = (dx / dist) * force
    const fy = (dy / dist) * force

    sourceNode.vx += fx
    sourceNode.vy += fy
    targetNode.vx -= fx
    targetNode.vy -= fy
  }
}
