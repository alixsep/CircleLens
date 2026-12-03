import { drawEdge } from "./draw-edge"
import { drawHighlight } from "./draw-highlight"
import { drawNode } from "./draw-node"

import type { HighlightFrame } from "./draw-highlight"
import type { Camera, GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

/**
 * Clears and redraws the whole graph scene for the current camera.
 *
 * @remarks
 * Canvas transforms are scoped with `save`/`restore`, so callers can reuse the
 * context after drawing without inheriting world-space translation or scale.
 */
export function drawGraph(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[],
  nodeMap: Map<string, GraphRuntimeNode>,
  camera: Camera,
  selectedNodeId: string | null,
  selectedEdgeId: string | null,
  direction: CanvasDirection,
  selfBadge: string,
  highlight: HighlightFrame | null = null,
) {
  ctx.clearRect(0, 0, width, height)

  ctx.save()

  ctx.translate(width / 2 + camera.x, height / 2 + camera.y)
  ctx.scale(camera.zoom, camera.zoom)

  for (const edge of edges) {
    drawEdge(ctx, edge, nodeMap, selectedEdgeId)
  }

  if (highlight) drawHighlight(ctx, highlight, edges, nodeMap)

  for (const node of nodes) {
    drawNode(ctx, node, camera, selectedNodeId, direction, selfBadge)
  }

  ctx.restore()
}
