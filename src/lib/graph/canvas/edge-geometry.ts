import type { GraphRuntimeNode } from "@/lib/graph/structure"

type Geometry = {
  sx: number
  sy: number
  tx: number
  ty: number
}

/** Computes the straight line used to render an undirected edge. */
export function computeEdgeGeometry(source: GraphRuntimeNode, target: GraphRuntimeNode): Geometry {
  return {
    sx: source.x,
    sy: source.y,
    tx: target.x,
    ty: target.y,
  }
}

/** Returns the shortest world-space distance from a point to a straight edge. */
export function getPointToEdgeDistance(
  x: number,
  y: number,
  source: GraphRuntimeNode,
  target: GraphRuntimeNode,
) {
  const { sx, sy, tx, ty } = computeEdgeGeometry(source, target)
  const edgeX = tx - sx
  const edgeY = ty - sy
  const lengthSquared = edgeX * edgeX + edgeY * edgeY

  if (lengthSquared === 0) return Math.hypot(x - sx, y - sy)

  const projection = ((x - sx) * edgeX + (y - sy) * edgeY) / lengthSquared
  const clampedProjection = Math.min(Math.max(projection, 0), 1)
  const closestX = sx + edgeX * clampedProjection
  const closestY = sy + edgeY * clampedProjection

  return Math.hypot(x - closestX, y - closestY)
}
