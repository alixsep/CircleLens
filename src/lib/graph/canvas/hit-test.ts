import { EDGE_RENDERING, HIT_RADIUS } from "./config"

import type { Point } from "./camera"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

function distanceToSegment(point: Point, from: Point, to: Point) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const lengthSquared = dx * dx + dy * dy
  const along = lengthSquared
    ? Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared))
    : 0

  return Math.hypot(point.x - from.x - dx * along, point.y - from.y - dy * along)
}

export function findNodeAt(nodes: GraphRuntimeNode[], point: Point) {
  return nodes.findLast((node) => Math.hypot(point.x - node.x, point.y - node.y) <= HIT_RADIUS)
}

export function findEdgeAt(
  edges: GraphEdge[],
  nodes: GraphRuntimeNode[],
  point: Point,
  zoom: number,
) {
  const nodeById = new Map(nodes.map((node) => [node.id, node]))

  return edges.findLast((edge) => {
    const source = nodeById.get(edge.source)
    const target = nodeById.get(edge.target)

    return (
      source &&
      target &&
      distanceToSegment(point, source, target) <= EDGE_RENDERING.HIT_TOLERANCE / zoom
    )
  })
}
