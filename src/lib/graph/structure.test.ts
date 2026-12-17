import { describe, expect, it } from "vitest"

import { createInitialPlan } from "@/lib/graph/plan"
import { createSampleGraph } from "@/lib/graph/sample"
import { createInitialGraph, parseGraphData } from "@/lib/graph/structure"

import v010 from "./saved-formats/v0.1.0.json"
import v020 from "./saved-formats/v0.2.0.json"
import v030 from "./saved-formats/v0.3.0.json"
import v040 from "./saved-formats/v0.4.0.json"
import v050 from "./saved-formats/v0.5.0.json"
import v070 from "./saved-formats/v0.7.0.json"

import type { GraphData } from "@/lib/graph/structure"

const createGraph = () => createInitialGraph({ me: "Me", targetA: "Ana", targetB: "Ben" })
const isValid = (graph: unknown) => parseGraphData(graph) !== null

function withPlan(plan: Partial<GraphData["plan"]>) {
  const graph = createGraph()
  return { ...graph, plan: { ...graph.plan, ...plan } }
}

describe("graph schema", () => {
  it("accepts the starter and sample graphs", () => {
    expect(isValid(createGraph())).toBe(true)
    expect(isValid(createSampleGraph((name) => name, "2026-06-01"))).toBe(true)
  })

  it.each([
    ["an out-of-range metric", (g: GraphData) => (g.nodes[1].W = 6)],
    ["out-of-range leverage", (g: GraphData) => (g.edges[0].leverage.sourceToTarget = 3)],
    ["a non-finite position", (g: GraphData) => (g.layout.nodes[1].x = Infinity)],
    ["a person without a position", (g: GraphData) => g.layout.nodes.pop()],
    ["a missing self node", (g: GraphData) => (g.nodes[0].id = "n9")],
    ["a duplicate person", (g: GraphData) => (g.nodes[2].id = "n2")],
    ["a self-connection", (g: GraphData) => (g.edges[0].target = "n1")],
    ["a tie to nobody", (g: GraphData) => (g.edges[0].target = "n9")],
    [
      "a reversed duplicate tie",
      (g: GraphData) => g.edges.push({ ...g.edges[0], id: "e3", source: "n2", target: "n1" }),
    ],
    ["a tag that does not exist", (g: GraphData) => (g.nodes[1].tags = ["t1"])],
    [
      "a person tagged twice with the same tag",
      (g: GraphData) => {
        g.tags = [{ id: "t1", name: "DJ", color: "coral" }]
        g.nodes[1].tags = ["t1", "t1"]
      },
    ],
  ])("rejects %s", (_, corrupt) => {
    const graph = createGraph()
    corrupt(graph)

    expect(isValid(graph)).toBe(false)
  })

  it("rejects plans about people who are not in the graph", () => {
    const week = { start: "2026-06-01", capital: { wealth: 0, social: 0, status: 0 }, skipped: [] }

    expect(
      isValid(withPlan({ week: { ...week, moves: [{ kind: "keep", personId: "n9" }] } })),
    ).toBe(false)
    expect(isValid(withPlan({ replies: { n9: [] } }))).toBe(false)
    expect(isValid(withPlan({ focus: { personId: "n2", goal: "status" } }))).toBe(true)
    expect(isValid(withPlan({ focus: { personId: "n1", goal: "status" } }))).toBe(false)
    expect(isValid(withPlan({ focus: { tagId: "t1", goal: "status" } }))).toBe(false)
    expect(
      isValid({
        ...withPlan({ focus: { tagId: "t1", goal: "status" } }),
        tags: [{ id: "t1", name: "Organizer", color: "teal" }],
      }),
    ).toBe(true)
  })
})

describe("parseGraphData", () => {
  it.each([
    ["v0.1.0", v010],
    ["v0.2.0", v020],
    ["v0.3.0", v030],
    ["v0.4.0", v040],
    ["v0.5.0", v050],
    ["v0.7.0", v070],
  ] as [string, Partial<GraphData>][])("loads a graph saved by %s", (_, saved) => {
    expect(parseGraphData(saved)).toMatchObject({
      schemaVersion: 5,
      tags: saved.tags ?? [],
      nodes: saved.nodes,
      edges: saved.edges,
      plan: saved.plan ?? createInitialPlan(),
    })
  })

  it("migrates the original combined format with neutral leverage", () => {
    const legacy = {
      nodeIdCounter: 3,
      nodes: [
        { id: "n1", label: "Me", W: 3, S: 3, R: 3, L: 0, x: 0, y: 0, vx: 0, vy: 0 },
        { id: "n2", label: "Ava", W: 2, S: 2, R: 2, L: 2, x: 10, y: 20, vx: 0, vy: 0 },
      ],
      edges: [{ id: "e1", source: "n1", target: "n2", type: 3 }],
    }

    expect(parseGraphData(legacy)).toMatchObject({
      schemaVersion: 5,
      plan: createInitialPlan(),
      nodes: [{ id: "n1" }, { id: "n2", label: "Ava" }],
      edges: [{ leverage: { sourceToTarget: 0, targetToSource: 0 } }],
      layout: { nodes: [{ nodeId: "n1" }, { nodeId: "n2", x: 10, y: 20 }] },
    })
  })

  it("migrates v2 graphs by starting an empty plan", () => {
    expect(parseGraphData({ ...createGraph(), schemaVersion: 2, plan: undefined })).toEqual(
      createGraph(),
    )
  })

  it("returns null for anything else", () => {
    expect(parseGraphData({ ...createGraph(), schemaVersion: 6 })).toBeNull()
    expect(parseGraphData("graph")).toBeNull()
  })
})
