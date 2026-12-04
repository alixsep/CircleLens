import { describe, expect, it } from "vitest"

import { stepPhysics } from "@/lib/graph/physics"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

const node = (id: string, x: number, y: number): GraphRuntimeNode => ({
  id,
  label: id,
  W: 0,
  S: 0,
  R: 0,
  x,
  y,
  vx: 0,
  vy: 0,
})

function settle(
  nodes: GraphRuntimeNode[],
  edges: GraphEdge[] = [],
  draggedId: string | null = null,
) {
  const nodeById = new Map(nodes.map((item) => [item.id, item]))
  for (let step = 0; step < 2000; step += 1) {
    if (!stepPhysics(nodes, edges, nodeById, draggedId)) return step
  }

  return Infinity
}

describe("stepPhysics", () => {
  it("pushes apart people placed on the same spot and comes to rest", () => {
    const nodes = [node("n1", 0, 0), node("n2", 0, 0), node("n3", 0, 0)]

    expect(settle(nodes)).toBeLessThan(Infinity)
    expect(nodes.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true)
    expect(Math.hypot(nodes[0].x - nodes[1].x, nodes[0].y - nodes[1].y)).toBeGreaterThan(50)
  })

  it("leaves the dragged person where the pointer put them", () => {
    const nodes = [node("n1", 0, 0), node("n2", 40, 0)]
    const edges: GraphEdge[] = [
      {
        id: "e1",
        source: "n1",
        target: "n2",
        type: 5,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
    ]

    settle(nodes, edges, "n2")

    expect(nodes[1]).toMatchObject({ x: 40, y: 0 })
  })
})
