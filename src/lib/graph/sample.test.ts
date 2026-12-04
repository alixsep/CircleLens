import { describe, expect, it } from "vitest"

import { createAnalysisContext, findRoutes } from "@/lib/graph/analysis"
import { createSampleGraph } from "@/lib/graph/sample"
import { parseGraphData } from "@/lib/graph/structure"

const TODAY = "2026-06-01"

describe("createSampleGraph", () => {
  it("builds a valid, labelled network with quiet ties dated back from today", () => {
    const graph = createSampleGraph((name) => name.toUpperCase(), TODAY)
    const arash = graph.nodes.find((node) => node.label === "ARASH")

    expect(parseGraphData(graph)).toEqual(graph)
    expect(graph.nodes[0]).toMatchObject({ id: "n1", label: "ME" })
    expect(arash?.lastContact).toBe("2025-11-13")
  })

  it("has people worth reaching through more than one route", () => {
    const { nodes, edges } = createSampleGraph((name) => name, TODAY)
    const context = createAnalysisContext(nodes, edges, { wealth: 1, social: 1, status: 1 }, TODAY)
    const zoe = nodes.find((node) => node.label === "zoe")?.id ?? ""

    expect(findRoutes(context, { personId: zoe, goal: "status" }).length).toBeGreaterThan(1)
  })
})
