import { describe, expect, it } from "vitest"

import { createSprings } from "@/lib/graph/canvas/springs"

const FRAME_MS = 16

describe("springs", () => {
  it("shows the first frame as it is, then eases toward new targets", () => {
    const { ease, advance } = createSprings()

    advance(0)
    expect(ease("rings", 1, 0)).toBe(1)

    advance(FRAME_MS)
    const fading = ease("rings", 0)
    expect(fading).toBeGreaterThan(0)
    expect(fading).toBeLessThan(1)

    advance(Number.POSITIVE_INFINITY)
    expect(ease("rings", 0)).toBe(0)
  })

  it("eases things that appear later in from where they start", () => {
    const { ease, advance } = createSprings()

    advance(0)
    ease("node:n1:grow", 1, 0)
    advance(FRAME_MS)
    ease("node:n1:grow", 1, 0)

    const appearing = ease("node:n2:grow", 1, 0)
    expect(appearing).toBeGreaterThan(0)
    expect(appearing).toBeLessThan(1)
  })

  it("forgets what was not drawn in the last frame", () => {
    const { ease, advance } = createSprings()

    advance(0)
    ease("node:n1:grow", 1, 0)
    ease("node:n2:grow", 1, 0)
    advance(FRAME_MS)
    ease("node:n1:grow", 1, 0)
    advance(FRAME_MS)

    expect(ease("node:n2:grow", 1, 0)).toBeLessThan(1)
  })

  it("springs slightly past the target before coming to rest", () => {
    const { ease, advance } = createSprings()
    const values: number[] = []

    advance(0)
    ease("node:n1:grow", 1, 0)
    for (let frame = 0; frame < 60; frame++) {
      advance(FRAME_MS)
      values.push(ease("node:n1:grow", 0))
    }

    expect(Math.min(...values)).toBeLessThan(0)
    expect(values.at(-1)).toBe(0)
  })
})
