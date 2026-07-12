import { ANALYSIS_RENDERING, EDGE_RENDERING } from "@/lib/graph/canvas/config"

import { getAnalysisPathPoints, getAnalysisPathStyle } from "./analysis-geometry"
import { computeEdgeGeometry } from "./edge-geometry"

import type { AnalysisHighlight } from "@/lib/graph/analysis"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

function tracePoints(ctx: CanvasRenderingContext2D, points: Array<{ x: number; y: number }>) {
  ctx.beginPath()
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y)
    else ctx.lineTo(point.x, point.y)
  })
}

/** Draws the base relationship and an optional displaced analysis lane. */
export function drawEdge(
  ctx: CanvasRenderingContext2D,
  edge: GraphEdge,
  nodeMap: Map<string, GraphRuntimeNode>,
  selectedEdgeId: string | null,
  analysis?: Pick<AnalysisHighlight, "color" | "kind">,
  timestamp = 0,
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

  if (analysis) {
    const points = getAnalysisPathPoints(
      geometry,
      getAnalysisPathStyle(analysis.kind),
      edge.id,
      ANALYSIS_RENDERING.EDGE_PATH_AMPLITUDE,
      ANALYSIS_RENDERING.EDGE_PATH_WAVELENGTH,
      ANALYSIS_RENDERING.EDGE_LANE_OFFSET,
      timestamp / 1800,
    )

    tracePoints(ctx, points)
    ctx.globalAlpha = 1
    ctx.strokeStyle = analysis.color
    ctx.lineWidth = 1.8
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.shadowColor = "transparent"
    ctx.shadowBlur = 0
    ctx.stroke()
  }

  ctx.restore()
}
