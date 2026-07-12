import { describe, expect, it } from "vitest"

import { getAnalysisPathPoints, getAnalysisPathStyle } from "@/lib/graph/canvas/analysis-geometry"

describe("analysis path geometry", () => {
  it("uses a distinct restrained path style for different analysis lenses", () => {
    expect(getAnalysisPathStyle("goalFit")).toBe("straight")
    expect(getAnalysisPathStyle("warmPath")).toBe("wave")
    expect(getAnalysisPathStyle("bridgeRisk")).toBe("zigzag")
    expect(getAnalysisPathStyle("reciprocityGap")).toBe("wave")
  })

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
})
