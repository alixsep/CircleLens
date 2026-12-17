import { describe, expect, it } from "vitest"

import {
  createAnalysisContext,
  describeMove,
  findRoutes,
  getStrongestGoal,
  isFocusedOn,
  planMoves,
} from "@/lib/graph/analysis"

import type { Focus } from "@/lib/graph/analysis"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

const TODAY = "2026-06-01"
const FOCUS = { personId: "n5", goal: "social" } as const

function node(id: string, label: string, data: Partial<GraphNode> = {}): GraphNode {
  return { id, label, W: 0, R: 0, S: 0, ...data }
}

function edge(id: string, source: string, target: string, type: GraphEdge["type"]): GraphEdge {
  return { id, source, target, type, leverage: { sourceToTarget: 0, targetToSource: 0 } }
}

const nodes = [
  node("n1", "Me"),
  node("n2", "Ana", { lastContact: TODAY }),
  node("n3", "Ben"),
  node("n4", "Cy"),
  node("n5", "Zoe", { R: 5 }),
  node("n6", "Eli", { lastContact: TODAY }),
]

const edges = [
  edge("e1", "n1", "n2", 4),
  edge("e2", "n1", "n3", 2),
  edge("e3", "n2", "n4", 3),
  edge("e4", "n3", "n4", 5),
  edge("e5", "n4", "n5", 4),
  edge("e6", "n1", "n6", 3),
  edge("e7", "n6", "n2", 3),
]

function analyze(graph: { nodes?: GraphNode[]; edges?: GraphEdge[] } = {}) {
  return createAnalysisContext(
    graph.nodes ?? nodes,
    graph.edges ?? edges,
    { wealth: 0, social: 1, status: 0 },
    TODAY,
  )
}

describe("findRoutes", () => {
  it("ranks routes by how warm their first tie is, warming a quiet tie before asking it", () => {
    expect(findRoutes(analyze(), FOCUS)).toMatchObject([
      {
        nodeIds: ["n1", "n2", "n4", "n5"],
        edgeIds: ["e1", "e3", "e5"],
        next: { kind: "introduce", personId: "n4", partnerId: "n2" },
      },
      {
        nodeIds: ["n1", "n3", "n4", "n5"],
        edgeIds: ["e2", "e4", "e5"],
        next: { kind: "revive", personId: "n3" },
      },
    ])
  })

  it("prefers routes through new people and through people strong in the goal", () => {
    const routes = (goal: Focus["goal"]) =>
      findRoutes(
        analyze({
          nodes: [
            node("n1", "Me"),
            node("n2", "Ana", { lastContact: TODAY }),
            node("n3", "Ben", { lastContact: TODAY }),
            node("n4", "Priya", { R: 5 }),
            node("n5", "Zoe"),
            node("n6", "Cy", { lastContact: TODAY }),
            node("n7", "Dan", { W: 5 }),
          ],
          edges: [
            edge("e1", "n1", "n2", 4),
            edge("e2", "n1", "n3", 4),
            edge("e3", "n1", "n6", 4),
            edge("e4", "n2", "n4", 4),
            edge("e5", "n3", "n4", 4),
            edge("e6", "n6", "n7", 4),
            edge("e7", "n4", "n5", 4),
            edge("e8", "n7", "n5", 4),
          ],
        }),
        { personId: "n5", goal },
      ).map(({ nodeIds }) => nodeIds.slice(1, -1).join(">"))

    expect(routes("social")).toEqual(["n2>n4", "n6>n7", "n3>n4"])
    expect(routes("wealth")).toEqual(["n6>n7", "n2>n4", "n3>n4"])
  })

  it("has nothing to find once the target is a direct tie or out of reach", () => {
    expect(findRoutes(analyze({ edges: [...edges, edge("e8", "n1", "n5", 1)] }), FOCUS)).toEqual([])
    expect(findRoutes(analyze({ edges: edges.filter(({ id }) => id !== "e5") }), FOCUS)).toEqual([])
  })
})

describe("focus moves", () => {
  it("puts the next step of each route ahead of the usual moves", () => {
    expect(planMoves(analyze(), 2, [], FOCUS)).toEqual([
      { kind: "introduce", personId: "n4", partnerId: "n2" },
      { kind: "revive", personId: "n3" },
    ])
  })
})

describe("focus on a tag", () => {
  const ORGANIZERS = { tagId: "t1", goal: "social" } as const
  const tagged = (ids: string[]) =>
    nodes.map((person) => (ids.includes(person.id) ? { ...person, tags: ["t1"] } : person))
  const extraOrganizer = [...tagged(["n5"]), node("n7", "Kian", { tags: ["t1"] })]
  const extraEdges = [...edges, edge("e8", "n6", "n7", 4)]

  it("finds routes to anyone with the tag, spreading them across different people", () => {
    const context = analyze({ nodes: extraOrganizer, edges: extraEdges })

    expect(findRoutes(context, ORGANIZERS).map(({ nodeIds }) => nodeIds.at(-1))).toEqual([
      "n7",
      "n5",
      "n5",
    ])
  })

  it("leaves out tagged people you already know, and names who each step leads to", () => {
    const context = analyze({ nodes: tagged(["n5", "n6"]) })
    const [route] = findRoutes(context, ORGANIZERS)

    expect(findRoutes(context, ORGANIZERS).every(({ nodeIds }) => !nodeIds.includes("n6"))).toBe(
      true,
    )
    expect(describeMove(route.next, context, ORGANIZERS).facts[0]).toEqual({
      key: "toward",
      value: "Zoe",
    })
    expect(findRoutes(analyze({ nodes: tagged(["n6"]) }), ORGANIZERS)).toEqual([])
  })

  it("aims a new focus at what the target people are strongest in", () => {
    expect(getStrongestGoal([node("n8", "A", { W: 4 }), node("n9", "B", { S: 3, R: 2 })])).toBe(
      "wealth",
    )
    expect(isFocusedOn(ORGANIZERS, { tagId: "t1" })).toBe(true)
    expect(isFocusedOn(ORGANIZERS, { personId: "t1" })).toBe(false)
  })
})
