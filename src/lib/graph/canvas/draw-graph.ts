import { canvasFontFamily } from "@/lib/fonts"
import { ME_NODE_ID } from "@/lib/graph/structure"

import {
  ANALYSIS_RENDERING,
  ATTRIBUTE_COLORS,
  EDGE_RENDERING,
  HIT_RADIUS,
  NODE_RENDERING,
} from "./config"
import { drawHighlight } from "./draw-highlight"

import type { Camera, Point, Viewport } from "./camera"
import type { HighlightFrame } from "./draw-highlight"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

type Scene = {
  nodes: GraphRuntimeNode[]
  edges: GraphEdge[]
  nodeById: Map<string, GraphRuntimeNode>
  camera: Camera
  selectedNodeId: string | null
  selectedEdgeId: string | null
  direction: CanvasDirection
  selfBadge: string
  highlight: HighlightFrame | null
}

export function strokeEdge(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  type: GraphEdge["type"],
  color: string,
) {
  const { dash, width } = EDGE_RENDERING.TYPES[type]

  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  ctx.stroke()
  ctx.setLineDash([])
}

export function drawNodeShape(
  ctx: CanvasRenderingContext2D,
  node: GraphRuntimeNode,
  selected = false,
  glow = 0,
) {
  const { BASE_RADIUS, RINGS, RING_WIDTH, RING_BG, RING_MAX_VALUE } = NODE_RENDERING

  ctx.beginPath()
  ctx.arc(node.x, node.y, BASE_RADIUS, 0, Math.PI * 2)
  ctx.fillStyle = selected ? NODE_RENDERING.SELECTED_FILL : NODE_RENDERING.FILL
  ctx.fill()
  if (!selected) {
    ctx.strokeStyle = NODE_RENDERING.BORDER_COLOR
    ctx.lineWidth = NODE_RENDERING.BORDER_WIDTH
    ctx.stroke()
  }

  ctx.lineWidth = RING_WIDTH
  for (const { metric, radius } of RINGS) {
    const value = Math.min(node[metric], RING_MAX_VALUE)

    ctx.beginPath()
    ctx.arc(node.x, node.y, radius, 0, Math.PI * 2)
    ctx.strokeStyle = RING_BG
    ctx.stroke()
    if (value <= 0) continue

    ctx.beginPath()
    ctx.arc(
      node.x,
      node.y,
      radius,
      -Math.PI / 2,
      -Math.PI / 2 + (value / RING_MAX_VALUE) * Math.PI * 2,
    )
    ctx.strokeStyle = ctx.shadowColor = ATTRIBUTE_COLORS[metric]
    ctx.shadowBlur = glow
    ctx.lineCap = "round"
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.lineCap = "butt"
  }
}

function drawNode(ctx: CanvasRenderingContext2D, node: GraphRuntimeNode, scene: Scene) {
  const { LABEL_SIZE, ME_LABEL_SCALE, BASE_RADIUS } = NODE_RENDERING
  const selected = node.id === scene.selectedNodeId
  const isMe = node.id === ME_NODE_ID
  const fontSize = isMe ? LABEL_SIZE * ME_LABEL_SCALE : LABEL_SIZE
  const baseline =
    node.y + HIT_RADIUS + BASE_RADIUS + (isMe ? (ME_LABEL_SCALE * BASE_RADIUS) / 2 : 0)

  drawNodeShape(
    ctx,
    node,
    selected,
    selected ? NODE_RENDERING.SELECTED_GLOW * scene.camera.zoom : 0,
  )

  ctx.fillStyle = isMe || selected ? NODE_RENDERING.LABEL_COLOR : NODE_RENDERING.LABEL_MUTED_COLOR
  ctx.font = `500 ${fontSize}px ${canvasFontFamily}`
  ctx.textAlign = "center"
  ctx.direction = scene.direction
  ctx.fillText(node.label, node.x, baseline)
  if (!isMe || !scene.selfBadge) return

  const side = scene.direction === "rtl" ? -1 : 1
  const labelWidth = ctx.measureText(node.label).width

  ctx.fillStyle = NODE_RENDERING.LABEL_MUTED_COLOR
  ctx.font = `600 ${fontSize * NODE_RENDERING.ME_BADGE_SCALE}px ${canvasFontFamily}`
  ctx.textAlign = scene.direction === "rtl" ? "right" : "left"
  ctx.fillText(
    scene.selfBadge,
    node.x + side * (labelWidth / 2 + NODE_RENDERING.ME_BADGE_GAP),
    baseline - fontSize * NODE_RENDERING.ME_BADGE_RAISE,
  )
}

export function drawGraph(
  ctx: CanvasRenderingContext2D,
  { width, height }: Viewport,
  scene: Scene,
) {
  const { nodes, edges, nodeById, camera, highlight } = scene
  const spotlight = highlight?.highlight.spotlight ? highlight.highlight : null
  const dimUnlessLit = (litIds: string[] | undefined, id: string) => {
    ctx.globalAlpha = !litIds || litIds.includes(id) ? 1 : ANALYSIS_RENDERING.SPOTLIGHT_DIM_ALPHA
  }

  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y)
  ctx.scale(camera.zoom, camera.zoom)

  for (const edge of edges) {
    const source = nodeById.get(edge.source)
    const target = nodeById.get(edge.target)
    if (!source || !target) continue

    dimUnlessLit(spotlight?.edgeIds, edge.id)
    const selected = edge.id === scene.selectedEdgeId
    strokeEdge(
      ctx,
      source,
      target,
      edge.type,
      selected ? EDGE_RENDERING.SELECTED_COLOR : EDGE_RENDERING.COLOR,
    )
  }

  ctx.globalAlpha = 1
  if (highlight) drawHighlight(ctx, highlight, edges, nodeById)

  for (const node of nodes) {
    dimUnlessLit(spotlight?.nodeIds, node.id)
    drawNode(ctx, node, scene)
  }

  ctx.restore()
}
