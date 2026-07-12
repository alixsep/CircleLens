import { describe, expect, it } from "vitest"

import { applyAttraction } from "@/lib/graph/physics/forces"
import { buildNodeLookups } from "@/lib/graph/physics/node-lookups"
import { updatePhysics } from "@/lib/graph/physics/simulation"
import { buildSpatialGrid, getGridKey } from "@/lib/graph/physics/spatial-grid"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

function createNode(id: string, x: number, y: number): GraphRuntimeNode {
  return {
    id,
    label: id,
    W: 0,
    S: 0,
    R: 0,
    x,
    y,
    vx: 0,
    vy: 0,
  }
}

describe("graph physics", () => {
  it("buckets nodes into stable spatial-grid cells", () => {
    const left = createNode("left", -1, 0)
    const origin = createNode("origin", 0, 0)

    const grid = buildSpatialGrid([left, origin])

    expect(grid.get(getGridKey(-1, 0))).toEqual([left])
    expect(grid.get(getGridKey(0, 0))).toEqual([origin])
  })

  it("applies stronger attraction for stronger relationships", () => {
    const weakSource = createNode("weak-source", 0, 0)
    const weakTarget = createNode("weak-target", 400, 0)
    const strongSource = createNode("strong-source", 0, 0)
    const strongTarget = createNode("strong-target", 400, 0)

    applyAttraction(
      [
        {
          id: "weak",
          source: weakSource.id,
          target: weakTarget.id,
          type: 1,
          leverage: { sourceToTarget: 0, targetToSource: 0 },
        },
      ],
      new Map([
        [weakSource.id, weakSource],
        [weakTarget.id, weakTarget],
      ]),
    )
    applyAttraction(
      [
        {
          id: "strong",
          source: strongSource.id,
          target: strongTarget.id,
          type: 5,
          leverage: { sourceToTarget: 0, targetToSource: 0 },
        },
      ],
      new Map([
        [strongSource.id, strongSource],
        [strongTarget.id, strongTarget],
      ]),
    )

    expect(strongSource.vx).toBeGreaterThan(weakSource.vx)
    expect(strongTarget.vx).toBeLessThan(weakTarget.vx)
  })

  it("keeps overlapping connected nodes finite", () => {
    const nodes = [createNode("n1", 0, 0), createNode("n2", 0, 0)]
    const edges: GraphEdge[] = [
      {
        id: "e1",
        source: "n1",
        target: "n2",
        type: 3,
        leverage: { sourceToTarget: 0, targetToSource: 0 },
      },
    ]

    updatePhysics(nodes, edges, null, buildNodeLookups(nodes))

    for (const node of nodes) {
      expect(Number.isFinite(node.x)).toBe(true)
      expect(Number.isFinite(node.y)).toBe(true)
      expect(Number.isFinite(node.vx)).toBe(true)
      expect(Number.isFinite(node.vy)).toBe(true)
    }

    expect(nodes[0].x).not.toBe(nodes[1].x)
  })

  it("does not move the dragged node position during integration", () => {
    const node = createNode("dragged", 100, 50)
    node.vx = 5
    node.vy = 5

    updatePhysics([node], [], node.id, buildNodeLookups([node]))

    expect(node.x).toBe(100)
    expect(node.y).toBe(50)
  })
})
