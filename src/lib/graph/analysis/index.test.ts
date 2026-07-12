import { describe, expect, it } from "vitest"

import { ANALYSIS_KINDS, analyzeGraph } from "@/lib/graph/analysis"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

function node(
  id: string,
  label: string,
  metrics: Partial<Pick<GraphRuntimeNode, "W" | "R" | "S">> = {},
): GraphRuntimeNode {
  return {
    id,
    label,
    W: metrics.W ?? 0,
    R: metrics.R ?? 0,
    S: metrics.S ?? 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  }
}

const nodes = [
  node("n1", "Me"),
  node("n2", "Broker", { W: 1, R: 1, S: 1 }),
  node("n3", "Wealth", { W: 5 }),
  node("n4", "Social", { R: 5 }),
  node("n5", "Island", { S: 5 }),
]

const edges: GraphEdge[] = [
  {
    id: "e1",
    source: "n1",
    target: "n2",
    type: 5,
    leverage: { sourceToTarget: -2, targetToSource: 2 },
  },
  {
    id: "e2",
    source: "n2",
    target: "n3",
    type: 2,
    leverage: { sourceToTarget: 0, targetToSource: 1 },
  },
  {
    id: "e3",
    source: "n2",
    target: "n4",
    type: 4,
    leverage: { sourceToTarget: 0, targetToSource: 0 },
  },
]

describe("analyzeGraph", () => {
  it("returns six distinct, explainable analysis lenses", () => {
    const recommendations = analyzeGraph(nodes, edges, { wealth: 1, social: 0, status: 0 })

    expect(recommendations.map((recommendation) => recommendation.kind)).toEqual(ANALYSIS_KINDS)
    expect(new Set(recommendations.map((recommendation) => recommendation.color)).size).toBe(6)
  })

  it("changes goal-fit ranking when the interest balance changes", () => {
    const wealthResult = analyzeGraph(nodes, edges, { wealth: 1, social: 0, status: 0 })[0]
    const socialResult = analyzeGraph(nodes, edges, { wealth: 0, social: 1, status: 0 })[0]

    expect(wealthResult.values.person).toBe("Wealth")
    expect(socialResult.values.person).toBe("Social")
  })

  it("resolves a warm introduction path with its exact canvas edges", () => {
    const warmPath = analyzeGraph(nodes, edges, { wealth: 1, social: 0, status: 0 }).find(
      (recommendation) => recommendation.kind === "warmPath",
    )

    expect(warmPath).toMatchObject({
      state: "action",
      values: { person: "Wealth", intermediary: "Broker" },
      nodeIds: ["n1", "n2", "n3"],
      edgeIds: ["e1", "e2"],
    })
  })

  it("detects a broker dependency without inventing a missing edge", () => {
    const bridge = analyzeGraph(nodes, edges, { wealth: 1, social: 0, status: 0 }).find(
      (recommendation) => recommendation.kind === "bridgeRisk",
    )

    expect(bridge).toMatchObject({
      state: "action",
      values: { person: "Broker" },
      nodeIds: ["n1", "n2", "n3"],
      edgeIds: ["e1", "e2"],
    })
  })

  it("flags directional reciprocity, dormant ties, and disconnected coverage independently", () => {
    const recommendations = analyzeGraph(nodes, edges, { wealth: 1, social: 0, status: 0 })
    const byKind = new Map(
      recommendations.map((recommendation) => [recommendation.kind, recommendation]),
    )

    expect(byKind.get("reciprocityGap")).toMatchObject({
      state: "action",
      values: { source: "Me", target: "Broker", gap: 4 },
      edgeIds: ["e1"],
    })
    expect(byKind.get("dormantTie")).toMatchObject({
      state: "action",
      values: { person: "Wealth", strength: 2 },
      edgeIds: ["e2"],
    })
    expect(byKind.get("coverage")).toMatchObject({
      state: "action",
      values: { person: "Island", components: 2 },
      nodeIds: ["n5"],
      edgeIds: [],
    })
  })

  it("returns safe clear states for a self-only graph", () => {
    const recommendations = analyzeGraph([node("n1", "Me")], [], {
      wealth: 0,
      social: 0,
      status: 0,
    })

    expect(recommendations).toHaveLength(6)
    expect(recommendations.every((recommendation) => recommendation.state === "clear")).toBe(true)
    expect(recommendations.every((recommendation) => recommendation.priority === 0)).toBe(true)
  })
})
