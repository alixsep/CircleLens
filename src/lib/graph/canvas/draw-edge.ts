import { EDGE_RENDERING } from "@/lib/graph/canvas/config"

import { computeEdgeGeometry } from "./edge-geometry"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

/** Draws a relationship line styled by its strength and selection state. */
export function drawEdge(
  ctx: CanvasRenderingContext2D,
  edge: GraphEdge,
  nodeMap: Map<string, GraphRuntimeNode>,
  selectedEdgeId: string | null,
) {
  const sourceNode = nodeMap.get(edge.source)
  const targetNode = nodeMap.get(edge.target)
  if (!sourceNode || !targetNode) return

  ctx.save()

  const geometry = computeEdgeGeometry(sourceNode, targetNode)
  ctx.beginPath()
  ctx.moveTo(geometry.sx, geometry.sy)
  ctx.lineTo(geometry.tx, geometry.ty)

  const style = EDGE_RENDERING.TYPES[edge.type]
  ctx.strokeStyle =
    edge.id === selectedEdgeId ? EDGE_RENDERING.SELECTED_COLOR : EDGE_RENDERING.NOT_SELECTED_COLOR
  ctx.setLineDash(style.dash)
  ctx.lineWidth = style.width
  ctx.stroke()
  ctx.setLineDash([])

  ctx.restore()
}
