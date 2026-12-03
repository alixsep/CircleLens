import { describe, expect, it } from "vitest"

import { analyzeLenses, createAnalysisContext, LENS_KINDS, LENS_STYLES } from "@/lib/graph/analysis"

import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

const TODAY = "2026-06-01"

function node(id: string, label: string, data: Partial<GraphNode> = {}): GraphNode {
  return { id, label, W: 0, R: 0, S: 0, ...data }
}

function edge(
  id: string,
  source: string,
  target: string,
  type: GraphEdge["type"],
  leverage: Partial<GraphEdge["leverage"]> = {},
): GraphEdge {
  return {
    id,
    source,
    target,
    type,
    leverage: { sourceToTarget: 0, targetToSource: 0, ...leverage },
  }
}

const nodes = [
  node("n1", "Me"),
  node("n2", "Ana", { W: 5, lastContact: "2026-04-22" }),
  node("n3", "Ben", { W: 4, lastContact: "2026-05-27" }),
  node("n4", "Cy", { W: 3 }),
  node("n5", "Dee", { lastContact: "2026-05-30" }),
  node("n6", "Eve", { W: 4 }),
  node("n7", "Isla", { W: 2 }),
]

const edges = [
  edge("e1", "n1", "n2", 4),
  edge("e2", "n1", "n3", 3, { targetToSource: 2 }),
  edge("e3", "n2", "n4", 4),
  edge("e4", "n1", "n5", 3, { sourceToTarget: -1, targetToSource: -1 }),
  edge("e5", "n1", "n6", 1),
]

const context = createAnalysisContext(nodes, edges, { wealth: 1, social: 0, status: 0 }, TODAY)
const lenses = analyzeLenses(context)

function findings(kind: (typeof LENS_KINDS)[number]) {
  return lenses.find((lens) => lens.kind === kind)?.findings ?? []
}

describe("analyzeLenses", () => {
  it("returns every lens in order with its own highlight style", () => {
    expect(lenses.map((lens) => lens.kind)).toEqual(LENS_KINDS)
    expect(findings("warmPath")[0]).toMatchObject(LENS_STYLES.warmPath)
  })

  it("ranks people by goal fit and explains how you reach each one", () => {
    expect(findings("goalFit").map((finding) => finding.message)).toEqual([
      "goalFit.direct",
      "goalFit.direct",
      "goalFit.direct",
      "goalFit.indirect",
      "goalFit.unreachable",
    ])
    expect(findings("goalFit")[3]).toMatchObject({
      values: { person: "Cy", fit: 60, intermediary: "Ana" },
      nodeIds: ["n1", "n2", "n4"],
      edgeIds: ["e1", "e3"],
    })
  })

  it("finds warm paths and the ties that are your only route to someone", () => {
    expect(findings("warmPath")).toMatchObject([
      { values: { person: "Cy", intermediary: "Ana" }, edgeIds: ["e1", "e3"] },
    ])
    expect(findings("bridgeRisk")).toMatchObject([
      { values: { person: "Ana", count: 1, dependent: "Cy" }, nodeIds: ["n1", "n2", "n4"] },
    ])
  })

  it("separates goodwill you can spend from ties where you give more", () => {
    const debt = createAnalysisContext(
      nodes,
      [edge("e1", "n1", "n2", 4, { sourceToTarget: 2 })],
      { wealth: 1, social: 0, status: 0 },
      TODAY,
    )

    expect(findings("reciprocityGap")).toMatchObject([
      { message: "reciprocityGap.credit", values: { person: "Ben" }, edgeIds: ["e2"] },
    ])
    expect(analyzeLenses(debt)[3].findings[0].message).toBe("reciprocityGap.debt")
  })

  it("lists ties gone quiet past their rhythm, including ones never logged", () => {
    expect(findings("dormantTie")).toMatchObject([
      { message: "dormantTie.quiet", values: { person: "Ana", days: 40, cadence: 21 } },
      { message: "dormantTie.unlogged", values: { person: "Eve" } },
    ])
  })

  it("points at people you cannot reach through anyone", () => {
    expect(findings("coverage")).toMatchObject([
      { values: { person: "Isla", fit: 40 }, nodeIds: ["n7"], edgeIds: [] },
    ])
  })
})
