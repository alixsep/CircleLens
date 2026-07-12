import { describe, expect, it } from "vitest"

import { computeEdgeGeometry, getPointToEdgeDistance } from "@/lib/graph/canvas/edge-geometry"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

const source = {
  id: "n1",
  label: "Source",
  W: 0,
  S: 0,
  R: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
} satisfies GraphRuntimeNode

const target = {
  ...source,
  id: "n2",
  label: "Target",
  x: 100,
} satisfies GraphRuntimeNode

describe("edge geometry", () => {
  it("uses a straight line for undirected edges", () => {
    expect(computeEdgeGeometry(source, target)).toEqual({
      sx: 0,
      sy: 0,
      tx: 100,
      ty: 0,
    })
  })

  it("measures distance to the nearest point on an edge segment", () => {
    expect(getPointToEdgeDistance(50, 6, source, target)).toBe(6)
    expect(getPointToEdgeDistance(110, 0, source, target)).toBe(10)
  })
})
