import { edgeConnectsNodes } from "@/lib/graph/structure"

import { getAnalysisPathPoints, measurePolyline, slicePolyline } from "./analysis-geometry"
import { ANALYSIS_RENDERING, NODE_RENDERING } from "./config"

import type { AnalysisPathPoint } from "./analysis-geometry"
import type { AnalysisHighlight } from "@/lib/graph/analysis"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

export type HighlightFrame = {
  highlight: AnalysisHighlight
  age: number
  animated: boolean
}

type Leg = { points: AnalysisPathPoint[]; lengths: number[]; start: number }

const RING_RADIUS =
  NODE_RENDERING.BASE_RADIUS + NODE_RENDERING.RING_SPACING * 3 + ANALYSIS_RENDERING.NODE_RING_OFFSET

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const easeOut = (value: number) => 1 - (1 - value) ** 3

function insetSegment(from: GraphRuntimeNode, to: GraphRuntimeNode) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length <= RING_RADIUS * 2) return null

  const unitX = dx / length
  const unitY = dy / length

  return {
    sx: from.x + unitX * RING_RADIUS,
    sy: from.y + unitY * RING_RADIUS,
    tx: to.x - unitX * RING_RADIUS,
    ty: to.y - unitY * RING_RADIUS,
  }
}

function buildRoute(
  { nodeIds, edgeIds, pattern }: AnalysisHighlight,
  edges: GraphEdge[],
  nodeMap: Map<string, GraphRuntimeNode>,
  motion: number,
) {
  const routeEdges = edges.filter((edge) => edgeIds.includes(edge.id))
  const legs: Leg[] = []
  const reach = [0]
  let length = 0

  for (let index = 1; index < nodeIds.length; index += 1) {
    const from = nodeMap.get(nodeIds[index - 1])
    const to = nodeMap.get(nodeIds[index])
    const edge = routeEdges.find((candidate) =>
      edgeConnectsNodes(candidate, nodeIds[index - 1], nodeIds[index]),
    )
    const segment = from && to && edge ? insetSegment(from, to) : null

    if (segment && edge) {
      const points = getAnalysisPathPoints(
        segment,
        pattern,
        edge.id,
        ANALYSIS_RENDERING.EDGE_PATH_AMPLITUDE,
        ANALYSIS_RENDERING.EDGE_PATH_WAVELENGTH,
        ANALYSIS_RENDERING.EDGE_LANE_OFFSET,
        motion,
      )
      const lengths = measurePolyline(points)

      legs.push({ points, lengths, start: length })
      length += lengths[lengths.length - 1]
    }

    reach.push(length)
  }

  return { legs, reach, length }
}

function strokeRange(ctx: CanvasRenderingContext2D, legs: Leg[], from: number, to: number) {
  for (const leg of legs) {
    const points = slicePolyline(leg.points, leg.lengths, from - leg.start, to - leg.start)
    if (points.length < 2) continue

    ctx.beginPath()
    points.forEach(({ x, y }, index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.stroke()
  }
}

function pointAlong(legs: Leg[], distance: number) {
  const leg = legs.findLast((candidate) => candidate.start <= distance)
  if (!leg) return null

  return slicePolyline(leg.points, leg.lengths, 0, distance - leg.start).at(-1) ?? null
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  node: GraphRuntimeNode,
  radius: number,
  sweep: number,
) {
  ctx.beginPath()
  ctx.arc(node.x, node.y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sweep)
  ctx.stroke()
}

/** Draws the selected insight as a route that draws itself in, then pulses toward its last person. */
export function drawHighlight(
  ctx: CanvasRenderingContext2D,
  { highlight, age, animated }: HighlightFrame,
  edges: GraphEdge[],
  nodeMap: Map<string, GraphRuntimeNode>,
) {
  const {
    REVEAL_MS,
    RING_SWEEP_MS,
    MOTION_PERIOD_MS,
    PULSE_SPEED,
    PULSE_LENGTH,
    PULSE_REST_MS,
    RIPPLE_MS,
    RIPPLE_GROWTH,
  } = ANALYSIS_RENDERING
  const time = animated ? age : Number.POSITIVE_INFINITY
  const route = buildRoute(highlight, edges, nodeMap, animated ? age / MOTION_PERIOD_MS : 0)
  const revealProgress = clamp01(time / REVEAL_MS)

  ctx.save()
  ctx.strokeStyle = highlight.color
  ctx.fillStyle = highlight.color
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  ctx.lineWidth = ANALYSIS_RENDERING.LANE_WIDTH
  strokeRange(ctx, route.legs, 0, route.length * revealProgress)

  ctx.lineWidth = ANALYSIS_RENDERING.NODE_RING_WIDTH
  highlight.nodeIds.forEach((nodeId, index) => {
    const node = nodeMap.get(nodeId)
    const reachedAt = route.length === 0 ? 0 : (route.reach[index] / route.length) * REVEAL_MS
    const sweep = easeOut(clamp01((time - reachedAt) / RING_SWEEP_MS))
    if (node && sweep > 0) drawRing(ctx, node, RING_RADIUS, sweep)
  })

  if (animated && age > REVEAL_MS + RING_SWEEP_MS) {
    const travelMs = route.length / PULSE_SPEED
    const cycleTime = (age - REVEAL_MS - RING_SWEEP_MS) % (travelMs + PULSE_REST_MS)

    if (cycleTime < travelMs) {
      const head = cycleTime * PULSE_SPEED

      ctx.strokeStyle = ANALYSIS_RENDERING.PULSE_COLOR
      ctx.fillStyle = ANALYSIS_RENDERING.PULSE_COLOR
      ctx.lineWidth = ANALYSIS_RENDERING.PULSE_WIDTH
      for (const share of [1, 0.66, 0.33]) {
        ctx.globalAlpha = 0.3
        strokeRange(ctx, route.legs, head - PULSE_LENGTH * share, head)
      }

      const point = pointAlong(route.legs, head)
      if (point) {
        ctx.globalAlpha = 1
        ctx.shadowColor = highlight.color
        ctx.shadowBlur = ANALYSIS_RENDERING.PULSE_GLOW
        ctx.beginPath()
        ctx.arc(point.x, point.y, ANALYSIS_RENDERING.PULSE_HEAD_RADIUS, 0, Math.PI * 2)
        ctx.fill()
      }
    } else {
      const ripple = clamp01((cycleTime - travelMs) / RIPPLE_MS)
      const target = nodeMap.get(highlight.nodeIds[highlight.nodeIds.length - 1])

      if (target && ripple < 1) {
        ctx.globalAlpha = 1 - ripple
        ctx.lineWidth = ANALYSIS_RENDERING.NODE_RING_WIDTH
        drawRing(ctx, target, RING_RADIUS + RIPPLE_GROWTH * easeOut(ripple), 1)
      }
    }
  }

  ctx.restore()
}
