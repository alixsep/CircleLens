import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/fonts", () => ({ canvasFontFamily: "sans-serif" }))

import { drawNode } from "@/lib/graph/canvas/draw-node"
import { DEFAULT_CAMERA } from "@/lib/graph/structure"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

const selfNode = {
  id: "n1",
  label: "Alix",
  W: 0,
  S: 0,
  R: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
} satisfies GraphRuntimeNode

function createContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn(() => ({ width: 30 })),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    lineCap: "butt",
    shadowColor: "",
    shadowBlur: 0,
    font: "",
    textAlign: "start",
    direction: "inherit",
  } as unknown as CanvasRenderingContext2D
}

describe("drawNode", () => {
  it("draws the localized self badge after the label in LTR", () => {
    const ctx = createContext()

    drawNode(ctx, selfNode, DEFAULT_CAMERA, null, "ltr", "Me")

    expect(ctx.fillText).toHaveBeenNthCalledWith(1, "Alix", 0, expect.any(Number))
    expect(ctx.fillText).toHaveBeenNthCalledWith(2, "Me", 17, expect.any(Number))
    expect(vi.mocked(ctx.fillText).mock.calls[1][2]).toBeLessThan(
      vi.mocked(ctx.fillText).mock.calls[0][2],
    )
  })

  it("draws the localized self badge before the label in RTL", () => {
    const ctx = createContext()

    drawNode(ctx, selfNode, DEFAULT_CAMERA, null, "rtl", "من")

    expect(ctx.fillText).toHaveBeenNthCalledWith(2, "من", -17, expect.any(Number))
  })
})
