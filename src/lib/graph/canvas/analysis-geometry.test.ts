import { describe, expect, it } from "vitest"

import {
  getAnalysisPathPoints,
  measurePolyline,
  slicePolyline,
} from "@/lib/graph/canvas/analysis-geometry"

describe("analysis path geometry", () => {
  it.each(["straight", "zigzag", "wave"] as const)(
    "builds a %s path in a displaced lane instead of on top of the base edge",
    (style) => {
      const points = getAnalysisPathPoints(
        { sx: 10, sy: 20, tx: 110, ty: 20 },
        style,
        "e1",
        3,
        22,
        8,
      )

      expect(points[0]).not.toEqual({ x: 10, y: 20 })
      expect(points.at(-1)?.x).toBe(110)
      expect(Math.abs((points.at(-1)?.y ?? 20) - 20)).toBeGreaterThan(4)
    },
  )

  it("handles exactly overlapping endpoints without non-finite geometry", () => {
    expect(getAnalysisPathPoints({ sx: 4, sy: 8, tx: 4, ty: 8 }, "wave", "e2", 3, 22)).toEqual([
      { x: 4, y: 8 },
    ])
  })

  it("measures a polyline and slices any distance range out of it", () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ]
    const lengths = measurePolyline(points)

    expect(lengths).toEqual([0, 10, 20])
    expect(slicePolyline(points, lengths, 5, 15)).toEqual([
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
    ])
    expect(slicePolyline(points, lengths, -5, 4)).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ])
    expect(slicePolyline(points, lengths, 12, 12)).toEqual([])
  })
})
