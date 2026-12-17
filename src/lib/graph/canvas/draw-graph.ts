import { canvasFontFamily } from "@/lib/fonts"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { clamp01 } from "@/lib/utils"

import { ANALYSIS_RENDERING, ATTRIBUTE_COLORS, EDGE_RENDERING, NODE_RENDERING } from "./config"
import { drawHighlight } from "./draw-highlight"

import type { Camera, Point, Viewport } from "./camera"
import type { HighlightFrame } from "./draw-highlight"
import type { Ease } from "./springs"
import type { GraphEdge, GraphNode, GraphRuntimeNode } from "@/lib/graph/structure"

type Spotlight = { nodeIds: ReadonlySet<string>; edgeIds: ReadonlySet<string> }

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
  spotlight: Spotlight | null
  tagColors: ReadonlyMap<string, string>
  rings: boolean
  tags: boolean
  ease: Ease
}

type Visibility = { rings: number; tags: number }

type NodeLook = Partial<Visibility> & {
  selected?: boolean
  glow?: number
  colors?: readonly string[]
  values?: Pick<GraphNode, "W" | "S" | "R">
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

function fillCore(ctx: CanvasRenderingContext2D, { x, y }: Point, colors: readonly string[]) {
  const top = -Math.PI / 2
  const turn = Math.PI * 2

  colors.forEach((color, index) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.arc(x, y, NODE_RENDERING.BASE_RADIUS, top + (index / colors.length) * turn, top + turn)
    ctx.fillStyle = color
    ctx.fill()
  })
}

export function drawNodeShape(
  ctx: CanvasRenderingContext2D,
  node: GraphRuntimeNode,
  { selected = false, glow = 0, rings = 1, tags = 1, colors = [], values = node }: NodeLook = {},
) {
  const { BASE_RADIUS, RINGS, RING_WIDTH, RING_BG, RING_MAX_VALUE } = NODE_RENDERING
  const alpha = ctx.globalAlpha

  fillCore(ctx, node, [selected ? NODE_RENDERING.SELECTED_FILL : NODE_RENDERING.FILL])
  if (colors.length > 0 && tags > 0) {
    ctx.globalAlpha = clamp01(alpha * tags)
    fillCore(ctx, node, colors)
    ctx.globalAlpha = alpha
  }
  ctx.beginPath()
  ctx.arc(node.x, node.y, BASE_RADIUS, 0, Math.PI * 2)
  ctx.strokeStyle = selected ? NODE_RENDERING.SELECTED_FILL : NODE_RENDERING.BORDER_COLOR
  ctx.lineWidth = NODE_RENDERING.BORDER_WIDTH
  ctx.stroke()
  if (rings <= 0) return

  ctx.globalAlpha = clamp01(alpha * rings)
  ctx.lineWidth = RING_WIDTH
  for (const ring of RINGS) {
    const radius = BASE_RADIUS + (ring.radius - BASE_RADIUS) * rings
    const value = Math.min(values[ring.metric], RING_MAX_VALUE)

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
    ctx.strokeStyle = ctx.shadowColor = ATTRIBUTE_COLORS[ring.metric]
    ctx.shadowBlur = glow
    ctx.lineCap = "round"
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.lineCap = "butt"
  }
  ctx.globalAlpha = alpha
}

function getNodeRadius(rings: number) {
  const { BASE_RADIUS, RINGS } = NODE_RENDERING

  return BASE_RADIUS + (RINGS[RINGS.length - 1].radius - BASE_RADIUS) * rings
}

function drawScaled(
  ctx: CanvasRenderingContext2D,
  { x, y }: Point,
  scale: number,
  draw: () => void,
) {
  if (scale === 1) return draw()

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(-x, -y)
  draw()
  ctx.restore()
}

function drawNode(
  ctx: CanvasRenderingContext2D,
  node: GraphRuntimeNode,
  scene: Scene,
  visibility: Visibility,
) {
  const { LABEL_SIZE, LABEL_OFFSET, ME_LABEL_SCALE, BASE_RADIUS } = NODE_RENDERING
  const { ease } = scene
  const selected = node.id === scene.selectedNodeId
  const isMe = node.id === ME_NODE_ID
  const fontSize = isMe ? LABEL_SIZE * ME_LABEL_SCALE : LABEL_SIZE
  const baseline =
    node.y +
    getNodeRadius(visibility.rings) +
    LABEL_OFFSET +
    (isMe ? (ME_LABEL_SCALE * BASE_RADIUS) / 2 : 0)

  drawNodeShape(ctx, node, {
    ...visibility,
    selected,
    glow: selected ? NODE_RENDERING.SELECTED_GLOW * scene.camera.zoom : 0,
    colors: (node.tags ?? []).flatMap((id) => scene.tagColors.get(id) ?? []),
    values: {
      W: ease(`node:${node.id}:W`, node.W),
      S: ease(`node:${node.id}:S`, node.S),
      R: ease(`node:${node.id}:R`, node.R),
    },
  })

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
  const { nodes, edges, nodeById, camera, highlight, spotlight, ease } = scene
  const light = (key: string, litIds: ReadonlySet<string> | undefined, id: string) =>
    ease(key, !litIds || litIds.has(id) ? 1 : ANALYSIS_RENDERING.SPOTLIGHT_DIM_ALPHA)
  const visibility = {
    rings: ease("rings", scene.rings ? 1 : 0),
    tags: ease("tags", scene.tags ? 1 : 0),
  }

  ctx.clearRect(0, 0, width, height)
  ctx.save()
  ctx.translate(width / 2 + camera.x, height / 2 + camera.y)
  ctx.scale(camera.zoom, camera.zoom)

  for (const edge of edges) {
    const source = nodeById.get(edge.source)
    const target = nodeById.get(edge.target)
    if (!source || !target) continue

    const drawn = Math.min(1, ease(`edge:${edge.id}:grow`, 1, 0))
    const end = {
      x: source.x + (target.x - source.x) * drawn,
      y: source.y + (target.y - source.y) * drawn,
    }
    const selected = edge.id === scene.selectedEdgeId

    ctx.globalAlpha = clamp01(light(`edge:${edge.id}:lit`, spotlight?.edgeIds, edge.id))
    strokeEdge(
      ctx,
      source,
      end,
      edge.type,
      selected ? EDGE_RENDERING.SELECTED_COLOR : EDGE_RENDERING.COLOR,
    )
  }

  ctx.globalAlpha = 1
  if (highlight) drawHighlight(ctx, highlight, edges, nodeById, getNodeRadius(visibility.rings))

  for (const node of nodes) {
    const grown = ease(`node:${node.id}:grow`, 1, 0)

    ctx.globalAlpha = clamp01(grown * light(`node:${node.id}:lit`, spotlight?.nodeIds, node.id))
    drawScaled(ctx, node, grown, () => drawNode(ctx, node, scene, visibility))
  }

  ctx.restore()
}
