import { canvasFontFamily } from "@/lib/fonts"
import { ANALYSIS_RENDERING, ATTRIBUTE_COLORS, NODE_RENDERING } from "@/lib/graph/canvas/config"
import { HIT_RADIUS, ME_NODE_ID } from "@/lib/graph/structure"

import type { Camera, GraphRuntimeNode } from "@/lib/graph/structure"

/**
 * Draws a graph node, its attribute rings, and its label in world space.
 *
 * @remarks
 * The focal "me" node receives distinct label styling. Ring values are capped
 * at the rendering maximum so out-of-range imported data cannot overdraw the
 * circle.
 */
export function drawNode(
  ctx: CanvasRenderingContext2D,
  n: GraphRuntimeNode,
  camera: Camera,
  selectedNodeId: string | null,
  direction: CanvasDirection,
  selfBadge: string,
  analysisColor?: string,
) {
  ctx.save()

  const isSelected = n.id === selectedNodeId

  if (analysisColor) {
    ctx.beginPath()
    ctx.arc(
      n.x,
      n.y,
      NODE_RENDERING.BASE_RADIUS +
        NODE_RENDERING.RING_SPACING * 3 +
        ANALYSIS_RENDERING.NODE_RING_OFFSET,
      0,
      Math.PI * 2,
    )
    ctx.strokeStyle = analysisColor
    ctx.globalAlpha = 1
    ctx.lineWidth = ANALYSIS_RENDERING.NODE_RING_WIDTH
    ctx.stroke()
  }

  ctx.beginPath()
  ctx.arc(n.x, n.y, NODE_RENDERING.BASE_RADIUS, 0, Math.PI * 2)
  ctx.fillStyle = isSelected ? NODE_RENDERING.SELECTED_COLOR : NODE_RENDERING.NOT_SELECTED_COLOR
  ctx.fill()

  if (!isSelected) {
    ctx.strokeStyle = NODE_RENDERING.BORDER_COLOR
    ctx.lineWidth = NODE_RENDERING.BORDER_WIDTH
    ctx.stroke()
  }

  const drawArc = (value: number, radius: number, color: string) => {
    ctx.beginPath()
    ctx.arc(n.x, n.y, radius, 0, Math.PI * 2)
    ctx.strokeStyle = NODE_RENDERING.RING_BG
    ctx.lineWidth = NODE_RENDERING.RING_WIDTH
    ctx.stroke()

    if (value > 0) {
      const normalized = Math.min(value, NODE_RENDERING.RING_MAX_VALUE)
      const angle = (normalized / NODE_RENDERING.RING_MAX_VALUE) * (Math.PI * 2)
      ctx.beginPath()
      ctx.arc(n.x, n.y, radius, -Math.PI / 2, -Math.PI / 2 + angle)
      ctx.strokeStyle = color
      ctx.lineWidth = NODE_RENDERING.RING_WIDTH
      ctx.lineCap = "round"

      if (isSelected) {
        ctx.shadowColor = color
        ctx.shadowBlur = NODE_RENDERING.SELECTED_GLOW_BLUR_INTENSITY * camera.zoom
      }

      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.shadowColor = "transparent"
      ctx.lineCap = "butt"
    }
  }

  const base = NODE_RENDERING.BASE_RADIUS
  const spacing = NODE_RENDERING.RING_SPACING

  drawArc(n.W, base + spacing * 1, ATTRIBUTE_COLORS.W)
  drawArc(n.R, base + spacing * 2, ATTRIBUTE_COLORS.R)
  drawArc(n.S, base + spacing * 3, ATTRIBUTE_COLORS.S)

  let fillStyle = isSelected
    ? NODE_RENDERING.LABEL_SELECTED_COLOR
    : NODE_RENDERING.LABEL_NOT_SELECTED_COLOR

  let fontSize = NODE_RENDERING.LABEL_SIZE
  let labelY = n.y

  if (n.id === ME_NODE_ID) {
    fillStyle = NODE_RENDERING.ME_LABEL_COLOR
    fontSize *= NODE_RENDERING.ME_LABEL_SIZE_MULTIPLIER
    labelY += NODE_RENDERING.ME_LABEL_SIZE_MULTIPLIER * (NODE_RENDERING.BASE_RADIUS / 2)
  }

  ctx.fillStyle = fillStyle
  ctx.font = `500 ${fontSize}px ${canvasFontFamily}`
  ctx.textAlign = "center"
  ctx.direction = direction

  const labelBaseline = labelY + HIT_RADIUS + NODE_RENDERING.BASE_RADIUS
  const labelWidth = ctx.measureText(n.label).width

  ctx.fillText(n.label, n.x, labelBaseline)

  if (n.id === ME_NODE_ID && selfBadge) {
    const badgeDirection = direction === "rtl" ? -1 : 1
    const badgeX = n.x + badgeDirection * (labelWidth / 2 + NODE_RENDERING.ME_BADGE_GAP)
    const badgeY = labelBaseline - fontSize * NODE_RENDERING.ME_BADGE_RAISE_MULTIPLIER

    ctx.fillStyle = NODE_RENDERING.ME_BADGE_COLOR
    ctx.font = `600 ${fontSize * NODE_RENDERING.ME_BADGE_SIZE_MULTIPLIER}px ${canvasFontFamily}`
    ctx.textAlign = direction === "rtl" ? "right" : "left"
    ctx.fillText(selfBadge, badgeX, badgeY)
  }

  ctx.restore()
}
