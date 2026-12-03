import { describe, expect, it, vi } from "vitest"

import { ANALYSIS_RENDERING } from "@/lib/graph/canvas/config"
import { drawHighlight } from "@/lib/graph/canvas/draw-highlight"

import type { AnalysisHighlight } from "@/lib/graph/analysis"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

const nodes: GraphRuntimeNode[] = [
  { id: "n1", label: "Me", W: 0, R: 0, S: 0, x: 0, y: 0, vx: 0, vy: 0 },
  { id: "n2", label: "Via", W: 0, R: 0, S: 0, x: 200, y: 0, vx: 0, vy: 0 },
  { id: "n3", label: "Goal", W: 0, R: 0, S: 0, x: 400, y: 0, vx: 0, vy: 0 },
]
const nodeMap = new Map(nodes.map((node) => [node.id, node]))

const edges: GraphEdge[] = [
  {
    id: "e1",
    source: "n2",
    target: "n1",
    type: 3,
    leverage: { sourceToTarget: 0, targetToSource: 0 },
  },
  {
    id: "e2",
    source: "n2",
    target: "n3",
    type: 3,
    leverage: { sourceToTarget: 0, targetToSource: 0 },
  },
]

const highlight: AnalysisHighlight = {
  color: "#22d3ee",
  pattern: "straight",
  nodeIds: ["n1", "n2", "n3"],
  edgeIds: ["e1", "e2"],
}

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
  } as unknown as CanvasRenderingContext2D
}

describe("drawHighlight", () => {
  it("draws the full route and closed rings when motion is reduced", () => {
    const ctx = createContext()

    drawHighlight(ctx, { highlight, age: 0, animated: false }, edges, nodeMap)

    const moves = vi.mocked(ctx.moveTo).mock.calls
    expect(moves).toHaveLength(2)
    expect(moves[0][0]).toBeGreaterThan(0)
    expect(vi.mocked(ctx.arc).mock.calls.map((call) => call[4])).toEqual([
      Math.PI * 1.5,
      Math.PI * 1.5,
      Math.PI * 1.5,
    ])
    expect(ctx.fill).not.toHaveBeenCalled()
  })

  it("starts from the first person and draws nothing before the route begins", () => {
    const ctx = createContext()

    drawHighlight(ctx, { highlight, age: 0, animated: true }, edges, nodeMap)

    expect(ctx.stroke).not.toHaveBeenCalled()
  })

  it("sends a pulse along the route once it is drawn", () => {
    const ctx = createContext()
    const settled = ANALYSIS_RENDERING.REVEAL_MS + ANALYSIS_RENDERING.RING_SWEEP_MS

    drawHighlight(ctx, { highlight, age: settled + 400, animated: true }, edges, nodeMap)

    expect(ctx.fill).toHaveBeenCalledTimes(1)
  })
})
