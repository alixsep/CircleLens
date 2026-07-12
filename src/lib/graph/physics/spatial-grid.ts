import { PHYSICS_CONFIG } from "@/lib/graph/physics/config"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

/** Buckets nodes by coarse world-space cells for neighborhood force checks. */
export type SpatialGrid = Map<string, GraphRuntimeNode[]>

/** Converts a world-space coordinate to the containing physics grid cell. */
export function getGridCoordinate(value: number) {
  return Math.floor(value / PHYSICS_CONFIG.CELL_SIZE)
}

/** Creates the stable lookup key used for a grid cell. */
export function getGridKey(gx: number, gy: number) {
  return `${gx},${gy}`
}

/** Builds the spatial index consumed by repulsion during a physics frame. */
export function buildSpatialGrid(nodes: GraphRuntimeNode[]) {
  const grid: SpatialGrid = new Map()

  for (const node of nodes) {
    const gx = getGridCoordinate(node.x)
    const gy = getGridCoordinate(node.y)
    const key = getGridKey(gx, gy)

    const cell = grid.get(key)
    if (cell) {
      cell.push(node)
    } else {
      grid.set(key, [node])
    }
  }

  return grid
}
