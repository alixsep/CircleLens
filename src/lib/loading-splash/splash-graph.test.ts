import { describe, expect, it } from "vitest"

import { createLoadingGraphScene } from "@/lib/loading-splash/splash-graph"

describe("loading splash graph", () => {
  it("creates the same scene for the same viewport and seed", () => {
    expect(createLoadingGraphScene(1200, 800, 123)).toEqual(createLoadingGraphScene(1200, 800, 123))
  })

  it("keeps the center node separate from visible background nodes", () => {
    const scene = createLoadingGraphScene(1200, 800, 123)

    expect(scene.centerNode.id).toBe("circlelens")
    expect(scene.visibleNodes.some((node) => node.id === scene.centerNode.id)).toBe(false)
    expect(scene.allNodes.some((node) => node.id === scene.centerNode.id)).toBe(true)
    expect(scene.centerEdges.every((edge) => edge.source === scene.centerNode.id)).toBe(true)
  })

  it("does not generate duplicate node or edge ids", () => {
    const scene = createLoadingGraphScene(390, 844, 999)
    const nodeIds = scene.allNodes.map((node) => node.id)
    const edgeIds = [...scene.backgroundEdges, ...scene.centerEdges].map((edge) => edge.id)

    expect(new Set(nodeIds).size).toBe(nodeIds.length)
    expect(new Set(edgeIds).size).toBe(edgeIds.length)
  })
})
