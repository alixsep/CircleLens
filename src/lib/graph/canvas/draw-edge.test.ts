import { describe, expect, it, vi } from "vitest"

import { drawEdge } from "@/lib/graph/canvas/draw-edge"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

const edge = {
  id: "e1",
  source: "n1",
  target: "n2",
  type: 3,
  leverage: { sourceToTarget: 0, targetToSource: 0 },
} satisfies GraphEdge

const nodes: GraphRuntimeNode[] = [
  { id: "n1", label: "One", W: 0, R: 0, S: 0, x: 0, y: 0, vx: 0, vy: 0 },
  { id: "n2", label: "Two", W: 0, R: 0, S: 0, x: 100, y: 0, vx: 0, vy: 0 },
]

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    setLineDash: vi.fn(),
    strokeStyle: "",
    lineWidth: 0,
    lineCap: "butt",
    lineJoin: "miter",
    globalAlpha: 1,
    shadowColor: "",
    shadowBlur: 0,
  } as unknown as CanvasRenderingContext2D
}

describe("drawEdge", () => {
  it("draws an opaque displaced analysis lane without a gradient", () => {
    const ctx = createContext()

    drawEdge(
      ctx,
      edge,
      new Map(nodes.map((node) => [node.id, node])),
      null,
      { kind: "warmPath", color: "#22d3ee" },
      900,
    )

    expect(ctx.stroke).toHaveBeenCalledTimes(2)
    expect(ctx.strokeStyle).toBe("#22d3ee")
    expect(ctx.globalAlpha).toBe(1)

    const moveCalls = vi.mocked(ctx.moveTo).mock.calls
    expect(moveCalls[0]).toEqual([0, 0])
    expect(moveCalls[1]).not.toEqual([0, 0])
  })
})
