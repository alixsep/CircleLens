"use client"

import { useEffect, useRef, useState } from "react"

import { EDGE_RENDERING } from "@/lib/graph/canvas/config"
import { drawNodeShape, strokeEdge } from "@/lib/graph/canvas/draw-graph"
import { createSplashScene, SPLASH_GRAPH } from "@/lib/loading-splash/splash-graph"
import { cn } from "@/lib/utils"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

const { canvas: STYLE, logo: LOGO } = SPLASH_GRAPH

function trimStart(from: GraphRuntimeNode, to: GraphRuntimeNode, by: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const trim = Math.min(by, length / 2) / length

  return { x: from.x + (to.x - from.x) * trim, y: from.y + (to.y - from.y) * trim }
}

function drawScene(canvas: HTMLCanvasElement, width: number, height: number, seed: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const ratio = Math.min(window.devicePixelRatio || 1, STYLE.maxPixelRatio)
  const { center, nodes, edges, logoEdges } = createSplashScene(width, height, seed)
  const nodeById = new Map([center, ...nodes].map((node) => [node.id, node]))

  canvas.width = Math.max(1, Math.floor(width * ratio))
  canvas.height = Math.max(1, Math.floor(height * ratio))
  ctx.setTransform(ratio, 0, 0, ratio, (width / 2) * ratio, (height / 2) * ratio)
  ctx.lineCap = "round"

  ctx.globalAlpha = STYLE.edgeOpacity
  for (const { source, target, type } of edges) {
    strokeEdge(ctx, nodeById.get(source)!, nodeById.get(target)!, type, EDGE_RENDERING.COLOR)
  }

  ctx.globalAlpha = STYLE.logoEdgeOpacity
  for (const { target, type } of logoEdges) {
    const node = nodeById.get(target)!
    strokeEdge(ctx, trimStart(center, node, LOGO.clearance), node, type, EDGE_RENDERING.COLOR)
  }

  ctx.lineCap = "butt"
  ctx.globalAlpha = STYLE.nodeOpacity
  for (const node of nodes) drawNodeShape(ctx, node)
}

export function LoadingGraphField() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    let drawnSize = ""
    let frame = 0
    const render = () => {
      const { width, height } = canvas.getBoundingClientRect()
      const size = `${Math.round(width)}x${Math.round(height)}`
      if (!width || !height || size === drawnSize) return

      drawnSize = size
      drawScene(canvas, width, height, seed)
      setReady(true)
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(render)
    })

    observer.observe(canvas)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-y-0 left-1/2 z-1 w-full min-w-125 -translate-x-1/2 overflow-hidden opacity-0 transition-opacity duration-420 ease-out",
        ready && "opacity-[0.78]",
      )}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full mask-[radial-gradient(ellipse_at_center,#000_0,#000_46%,rgb(0_0_0/0.52)_68%,transparent_92%)] opacity-[0.72] grayscale saturate-[0.1] [-webkit-mask-image:radial-gradient(ellipse_at_center,#000_0,#000_46%,rgb(0_0_0/0.52)_68%,transparent_92%)]"
      />
    </div>
  )
}
