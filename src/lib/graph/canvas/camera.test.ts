import { describe, expect, it } from "vitest"

import { centerCameraOn, glideCamera } from "@/lib/graph/canvas/camera"

describe("camera", () => {
  it("centers a point on screen at the current zoom", () => {
    expect(centerCameraOn({ x: 40, y: -20, zoom: 2 }, { x: 10, y: 5 })).toEqual({
      x: -20,
      y: -10,
      zoom: 2,
    })
  })

  it("glides part of the way each frame and settles exactly on the target", () => {
    const start = { x: 0, y: 0, zoom: 1 }
    const target = { x: 300, y: -120, zoom: 2 }
    const halfway = glideCamera(start, target, 60)

    expect(halfway.x).toBeGreaterThan(0)
    expect(halfway.x).toBeLessThan(target.x)
    expect(halfway.zoom).toBeGreaterThan(1)
    expect(glideCamera(start, target, Number.POSITIVE_INFINITY)).toBe(target)
  })
})
