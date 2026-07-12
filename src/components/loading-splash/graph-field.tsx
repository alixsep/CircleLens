"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { ATTRIBUTE_COLORS, EDGE_RENDERING, NODE_RENDERING } from "@/lib/graph/canvas/config"
import { createLoadingGraphScene } from "@/lib/loading-splash/splash-graph"
import { LOADING_GRAPH_CONFIG } from "@/lib/loading-splash/splash-screen"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"
import type { LoadingGraphScene } from "@/lib/loading-splash/splash-graph"

/**
 * Resizes the backing canvas for crisp drawing without allowing very high DPR
 * devices to over-allocate during the splash.
 *
 * @returns The pixel ratio applied to the drawing context.
 */
function sizeCanvas(canvas: HTMLCanvasElement, width: number, height: number) {
  const pixelRatio = Math.min(
    window.devicePixelRatio || 1,
    LOADING_GRAPH_CONFIG.canvas.maxPixelRatio,
  )
  const displayWidth = Math.max(1, Math.floor(width * pixelRatio))
  const displayHeight = Math.max(1, Math.floor(height * pixelRatio))

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth
    canvas.height = displayHeight
  }

  return pixelRatio
}

/** Draws one lightweight, straight splash edge. */
function drawLightEdge(
  ctx: CanvasRenderingContext2D,
  edge: GraphEdge,
  nodeMap: Map<string, GraphRuntimeNode>,
  options: { trimSource?: number; trimTarget?: number } = {},
) {
  const sourceNode = nodeMap.get(edge.source)
  const targetNode = nodeMap.get(edge.target)
  if (!sourceNode || !targetNode) return

  const dx = targetNode.x - sourceNode.x
  const dy = targetNode.y - sourceNode.y
  const length = Math.hypot(dx, dy) || 1
  const unitX = dx / length
  const unitY = dy / length
  const trimSource = Math.min(options.trimSource ?? 0, length / 2)
  const trimTarget = Math.min(options.trimTarget ?? 0, length / 2)
  const startX = sourceNode.x + unitX * trimSource
  const startY = sourceNode.y + unitY * trimSource
  const endX = targetNode.x - unitX * trimTarget
  const endY = targetNode.y - unitY * trimTarget
  const style = EDGE_RENDERING.TYPES[edge.type]

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(startX, startY)
  ctx.lineTo(endX, endY)
  ctx.strokeStyle = EDGE_RENDERING.NOT_SELECTED_COLOR
  ctx.setLineDash(style.dash)
  ctx.lineWidth = style.width
  ctx.lineCap = "round"
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()
}

/** Draws one attribute ring for a splash graph node. */
function drawRing(
  ctx: CanvasRenderingContext2D,
  node: GraphRuntimeNode,
  value: number,
  radius: number,
  color: string,
) {
  ctx.beginPath()
  ctx.arc(node.x, node.y, radius, 0, Math.PI * 2)
  ctx.strokeStyle = NODE_RENDERING.RING_BG
  ctx.lineWidth = NODE_RENDERING.RING_WIDTH
  ctx.stroke()

  if (value <= 0) return

  const angle =
    (Math.min(value, NODE_RENDERING.RING_MAX_VALUE) / NODE_RENDERING.RING_MAX_VALUE) * Math.PI * 2

  ctx.beginPath()
  ctx.arc(node.x, node.y, radius, -Math.PI / 2, -Math.PI / 2 + angle)
  ctx.strokeStyle = color
  ctx.lineWidth = NODE_RENDERING.RING_WIDTH
  ctx.lineCap = "round"
  ctx.stroke()
  ctx.lineCap = "butt"
}

function drawLightNode(ctx: CanvasRenderingContext2D, node: GraphRuntimeNode) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(node.x, node.y, NODE_RENDERING.BASE_RADIUS, 0, Math.PI * 2)
  ctx.fillStyle = NODE_RENDERING.NOT_SELECTED_COLOR
  ctx.fill()
  ctx.strokeStyle = NODE_RENDERING.BORDER_COLOR
  ctx.lineWidth = NODE_RENDERING.BORDER_WIDTH
  ctx.stroke()

  const base = NODE_RENDERING.BASE_RADIUS
  const spacing = NODE_RENDERING.RING_SPACING

  drawRing(ctx, node, node.W, base + spacing * 1, ATTRIBUTE_COLORS.W)
  drawRing(ctx, node, node.R, base + spacing * 2, ATTRIBUTE_COLORS.R)
  drawRing(ctx, node, node.S, base + spacing * 3, ATTRIBUTE_COLORS.S)
  ctx.restore()
}

/** Renders the complete static splash graph into the provided canvas. */
function drawLoadingGraph(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  graph: LoadingGraphScene,
) {
  const pixelRatio = sizeCanvas(canvas, width, height)
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const nodeMap = new Map(graph.allNodes.map((node) => [node.id, node]))

  ctx.save()
  ctx.translate(width / 2 + graph.camera.x, height / 2 + graph.camera.y)
  ctx.scale(graph.camera.zoom, graph.camera.zoom)

  ctx.globalAlpha = LOADING_GRAPH_CONFIG.canvas.backgroundEdgeOpacity
  for (const edge of graph.backgroundEdges) {
    drawLightEdge(ctx, edge, nodeMap)
  }

  ctx.globalAlpha = LOADING_GRAPH_CONFIG.canvas.centerEdgeOpacity
  for (const edge of graph.centerEdges) {
    drawLightEdge(ctx, edge, nodeMap, {
      trimSource: LOADING_GRAPH_CONFIG.centerConnections.logoClearance,
    })
  }

  ctx.globalAlpha = LOADING_GRAPH_CONFIG.canvas.nodeOpacity
  for (const node of graph.visibleNodes) {
    drawLightNode(ctx, node)
  }

  ctx.restore()
}

/**
 * Creates a browser-safe random seed for the splash scene.
 *
 * @remarks
 * `crypto.getRandomValues` is preferred when available; the fallback is only
 * used in browser-like environments without that API.
 */
function createGraphSeed() {
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    return crypto.getRandomValues(new Uint32Array(1))[0]
  }

  return Math.floor((Date.now() + Math.random() * 1_000_000) % 2 ** 32)
}

/**
 * Draws a splash graph if the canvas is mounted.
 *
 * @returns `true` when a render was performed.
 */
function renderCanvas(
  canvas: HTMLCanvasElement | null,
  width: number,
  height: number,
  seed: number,
) {
  if (!canvas) return false

  drawLoadingGraph(canvas, width, height, createLoadingGraphScene(width, height, seed))
  return true
}

/**
 * Decorative graph field behind the loading logo.
 *
 * @remarks
 * The component renders only when it has non-zero dimensions and reuses one
 * seed across resizes so layout changes do not reshuffle the scene.
 */
export function LoadingGraphField() {
  const fieldRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const lastRenderSizeRef = useRef({ width: 0, height: 0 })
  const seedRef = useRef<number | null>(null)
  const [isReady, setIsReady] = useState(false)

  const render = useCallback(() => {
    const field = fieldRef.current
    if (!field) return

    const { width, height } = field.getBoundingClientRect()
    if (width === 0 || height === 0) return

    const roundedWidth = Math.round(width)
    const roundedHeight = Math.round(height)
    const lastRenderSize = lastRenderSizeRef.current

    if (lastRenderSize.width === roundedWidth && lastRenderSize.height === roundedHeight) {
      return
    }

    seedRef.current ??= createGraphSeed()

    if (renderCanvas(canvasRef.current, width, height, seedRef.current)) {
      lastRenderSizeRef.current = {
        width: roundedWidth,
        height: roundedHeight,
      }
      setIsReady(true)
    }
  }, [])

  const setFieldRef = useCallback(
    (field: HTMLDivElement | null) => {
      fieldRef.current = field
      render()
    },
    [render],
  )

  const setCanvasRef = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      canvasRef.current = canvas
      render()
    },
    [render],
  )

  useEffect(() => {
    const field = fieldRef.current
    if (!field) return

    let animationFrame = 0

    const scheduleRender = () => {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = window.requestAnimationFrame(render)
    }

    const resizeObserver = new ResizeObserver(scheduleRender)
    resizeObserver.observe(field)
    window.addEventListener("resize", scheduleRender)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      resizeObserver.disconnect()
      window.removeEventListener("resize", scheduleRender)
    }
  }, [render])

  return (
    <div
      ref={setFieldRef}
      className={`pointer-events-none absolute inset-y-0 left-1/2 z-1 w-full min-w-125 -translate-x-1/2 overflow-hidden opacity-0 transition-opacity duration-420 ease-out ${
        isReady ? "opacity-[0.78]" : ""
      }`}
      aria-hidden="true"
    >
      <canvas
        ref={setCanvasRef}
        className="absolute inset-0 h-full w-full mask-[radial-gradient(ellipse_at_center,#000_0,#000_46%,rgb(0_0_0/0.52)_68%,transparent_92%)] opacity-[0.72] grayscale saturate-[0.1] [-webkit-mask-image:radial-gradient(ellipse_at_center,#000_0,#000_46%,rgb(0_0_0/0.52)_68%,transparent_92%)]"
      />
    </div>
  )
}
